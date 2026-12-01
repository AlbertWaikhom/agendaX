import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { Database } from '../../database/database';
import { DATABASE_NAME } from '../../database/schema';
import { UserRepository } from '../../database/repositories/userRepository';
import { TaskRepository } from '../../database/repositories/taskRepository';
import { EventRepository } from '../../database/repositories/eventRepository';
import { ExpenseRepository } from '../../database/repositories/expenseRepository';
import { FinanceRepository } from '../../database/repositories/financeRepository';
import { NoteRepository } from '../../database/repositories/noteRepository';
import { UrlRepository } from '../../database/repositories/urlRepository';
import { NotificationRepository } from '../../database/repositories/notificationRepository';
import { SettingsRepository } from '../../database/repositories/settingsRepository';
import { AttachmentRepository } from '../../database/repositories/attachmentRepository';
import { FileStorage } from '../../storage/fileStorage';
import { CURRENT_APP_VERSION } from '../updateService';
import {
  BackupHistoryEntry,
  BackupRecordCounts,
  CompleteWorkspaceSnapshot,
  WorkspaceStorageStats,
} from './backupManifest';

type FlushHook = () => Promise<void> | void;
const flushHooks = new Set<FlushHook>();

/**
 * Registers a pending-write flush callback (e.g. open Tablet/Mobile Note editor autosave)
 * so snapshots never capture half-written handwriting strokes or rich-text edits.
 */
export function registerBackupFlushHook(hook: FlushHook): () => void {
  flushHooks.add(hook);
  return () => {
    flushHooks.delete(hook);
  };
}

export async function flushAllPendingWrites(): Promise<void> {
  const hooks = Array.from(flushHooks);
  for (const hook of hooks) {
    try {
      await hook();
    } catch (e) {
      console.warn('[DatabaseSnapshot] Flush hook warning:', e);
    }
  }
  await Database.checkpointAsync();
}

export async function getCurrentSchemaVersion(): Promise<number> {
  try {
    const db = await Database.getDatabaseAsync();
    const res = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
    return res?.user_version || 7;
  } catch {
    return 7;
  }
}

export async function verifyDatabaseIntegrity(): Promise<{ ok: boolean; detail: string }> {
  try {
    const db = await Database.getDatabaseAsync();
    const res = await db.getFirstAsync<{ integrity_check: string }>('PRAGMA integrity_check;');
    const detail = res?.integrity_check || 'ok';
    return { ok: detail.toLowerCase() === 'ok', detail };
  } catch (e: any) {
    return { ok: false, detail: e?.message || 'integrity_check failed' };
  }
}

/**
 * Captures a complete, consistent snapshot of ALL SQLite tables (v1..v7)
 * plus a binary SQLite file snapshot serialized after WAL checkpoint.
 */
export async function captureCompleteDatabaseSnapshot(): Promise<{
  snapshot: CompleteWorkspaceSnapshot;
  sqliteBytes: Uint8Array;
  schemaVersion: number;
  recordCounts: BackupRecordCounts;
}> {
  await flushAllPendingWrites();

  const db = await Database.getDatabaseAsync();
  const integrity = await verifyDatabaseIntegrity();
  if (!integrity.ok) {
    throw new Error(`SQLite integrity check failed before backup: ${integrity.detail}`);
  }

  const schemaVersion = await getCurrentSchemaVersion();

  const [
    user,
    tasks,
    taskActivity,
    events,
    expenses,
    financialAccounts,
    budgets,
    categoryBudgets,
    subscriptions,
    subscriptionPayments,
    savingsGoals,
    savingsContributions,
    finPrefRows,
    notes,
    notebooks,
    noteCategories,
    noteTemplates,
    noteRevRows,
    editorPrefRows,
    urls,
    notifications,
    settings,
    attachments,
  ] = await Promise.all([
    UserRepository.getUser(),
    TaskRepository.getAllTasks(),
    TaskRepository.getRecentActivity(5000).catch(() => []),
    EventRepository.getAllEvents(),
    ExpenseRepository.getAllExpenses(),
    FinanceRepository.getAllAccounts().catch(() => []),
    FinanceRepository.getAllBudgets().catch(() => []),
    FinanceRepository.getAllCategoryBudgets().catch(() => []),
    FinanceRepository.getAllSubscriptions().catch(() => []),
    FinanceRepository.getAllSubscriptionPayments().catch(() => []),
    FinanceRepository.getAllSavingsGoals().catch(() => []),
    FinanceRepository.getAllSavingsContributions().catch(() => []),
    db
      .getAllAsync<{ key: string; value: string }>('SELECT key, value FROM financial_preferences;')
      .catch(() => []),
    NoteRepository.getAllNotes(),
    NoteRepository.getAllNotebooks().catch(() => []),
    NoteRepository.getCustomCategories().catch(() => []),
    NoteRepository.getCustomTemplates().catch(() => []),
    db
      .getAllAsync<any>('SELECT * FROM note_revisions ORDER BY saved_at DESC;')
      .catch(() => []),
    db
      .getAllAsync<{ key: string; value: string }>('SELECT key, value FROM editor_preferences;')
      .catch(() => []),
    UrlRepository.getAllUrls(),
    NotificationRepository.getAllNotifications(),
    SettingsRepository.getSettings(),
    AttachmentRepository.getAllAttachments().catch(() => []),
  ]);

  const parseKvMap = (rows: Array<{ key: string; value: string }>): Record<string, any> => {
    const out: Record<string, any> = {};
    for (const r of rows) {
      try {
        out[r.key] = JSON.parse(r.value);
      } catch {
        out[r.key] = r.value;
      }
    }
    return out;
  };

  const financialPreferences = parseKvMap(finPrefRows);
  const editorPreferences = parseKvMap(editorPrefRows);

  const noteRevisions = noteRevRows.map((row: any) => ({
    id: row.id,
    noteId: row.note_id,
    title: row.title,
    contentPreview: row.content_preview || '',
    snapshotJson: row.snapshot_json,
    savedAt: row.saved_at,
  }));

  // Omit ephemeral device-only notification tokens & biometric prompt lockouts from portable settings
  const sanitizedSettings = settings
    ? {
        ...settings,
        security: settings.security
          ? {
              appLockEnabled: Boolean(settings.security.appLockEnabled),
              lockMode: settings.security.lockMode,
              lockedPages: settings.security.lockedPages || [],
              // Do not blindly transfer device biometric enrollment or raw PIN as unprotected defaults
              biometricsEnabled: false,
              customPin: null,
            }
          : undefined,
      }
    : undefined;

  const snapshot: CompleteWorkspaceSnapshot = {
    user,
    tasks,
    taskActivity,
    events,
    expenses,
    financialAccounts,
    budgets,
    categoryBudgets,
    subscriptions,
    subscriptionPayments,
    savingsGoals,
    savingsContributions,
    financialPreferences,
    notes,
    notebooks,
    noteCategories,
    noteTemplates,
    noteRevisions,
    editorPreferences,
    urls,
    notifications,
    settings: sanitizedSettings,
    attachments,
  };

  // Consistent SQLite binary snapshot after WAL checkpoint
  await Database.checkpointAsync();
  let sqliteBytes: Uint8Array;
  try {
    sqliteBytes = await db.serializeAsync('main');
  } catch (serializeErr) {
    console.warn('[DatabaseSnapshot] serializeAsync fallback:', serializeErr);
    sqliteBytes = new Uint8Array(0);
  }

  const recordCounts: BackupRecordCounts = {
    tasks: tasks.length,
    taskActivity: taskActivity.length,
    events: events.length,
    expenses: expenses.length,
    financialAccounts: financialAccounts.length,
    budgets: budgets.length,
    categoryBudgets: categoryBudgets.length,
    subscriptions: subscriptions.length,
    subscriptionPayments: subscriptionPayments.length,
    savingsGoals: savingsGoals.length,
    savingsContributions: savingsContributions.length,
    notes: notes.length,
    notebooks: notebooks.length,
    noteCategories: noteCategories.length,
    noteTemplates: noteTemplates.length,
    noteRevisions: noteRevisions.length,
    urls: urls.length,
    notifications: notifications.length,
    attachments: attachments.length,
  };

  return {
    snapshot,
    sqliteBytes,
    schemaVersion,
    recordCounts,
  };
}

const BACKUP_HISTORY_KEY = 'backupHistory';

export async function getBackupHistory(): Promise<BackupHistoryEntry[]> {
  try {
    const db = await Database.getDatabaseAsync();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?;',
      [BACKUP_HISTORY_KEY]
    );
    if (!row?.value) return [];
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function recordBackupHistory(entry: BackupHistoryEntry): Promise<void> {
  try {
    const db = await Database.getDatabaseAsync();
    const current = await getBackupHistory();
    const updated = [entry, ...current].slice(0, 15);
    await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [
      BACKUP_HISTORY_KEY,
      JSON.stringify(updated),
    ]);
  } catch (e) {
    console.warn('[DatabaseSnapshot] Failed saving backup history:', e);
  }
}

export async function getWorkspaceStorageStats(): Promise<WorkspaceStorageStats> {
  try {
    const db = await Database.getDatabaseAsync();
    const [
      tasksCnt,
      eventsCnt,
      expensesCnt,
      budgetsCnt,
      subsCnt,
      goalsCnt,
      notesCnt,
      notebooksCnt,
      urlsCnt,
      attachments,
      history,
    ] = await Promise.all([
      TaskRepository.countTasks(),
      EventRepository.countEvents(),
      ExpenseRepository.countExpenses(),
      db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM budgets;').then((r) => r?.c || 0).catch(() => 0),
      db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM subscriptions;').then((r) => r?.c || 0).catch(() => 0),
      db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM savings_goals;').then((r) => r?.c || 0).catch(() => 0),
      NoteRepository.countNotes(),
      db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM notebooks;').then((r) => r?.c || 0).catch(() => 0),
      UrlRepository.countUrls(),
      AttachmentRepository.getAllAttachments().catch(() => []),
      getBackupHistory(),
    ]);

    const totalRecords =
      tasksCnt + eventsCnt + expensesCnt + budgetsCnt + subsCnt + goalsCnt + notesCnt + notebooksCnt + urlsCnt;

    let databaseBytes = 0;
    try {
      const serialized = await db.serializeAsync('main');
      databaseBytes = serialized?.byteLength || 0;
    } catch {
      if (Platform.OS !== 'web') {
        try {
          const sqliteFile = new File(Paths.document, 'SQLite', DATABASE_NAME);
          if (sqliteFile.exists) {
            databaseBytes = sqliteFile.size || 0;
          }
        } catch {
          databaseBytes = 0;
        }
      }
    }

    let mediaBytes = 0;
    const seenRel = new Set<string>();
    for (const att of attachments) {
      if (att.relativePath) seenRel.add(att.relativePath);
      mediaBytes += Number(att.fileSize || 0);
    }

    if (Platform.OS !== 'web') {
      try {
        const rootDir = FileStorage.getRootDirectory();
        for (const rel of seenRel) {
          const f = new File(rootDir, rel);
          if (f.exists && typeof f.size === 'number' && f.size > 0) {
            // Prefer exact disk size if larger/non-zero
            mediaBytes = Math.max(mediaBytes, f.size);
          }
        }
      } catch {
        // Ignore stat error
      }
    }

    return {
      lastBackupAt: history[0]?.createdAt || null,
      databaseBytes,
      mediaBytes,
      mediaFilesCount: attachments.length,
      totalRecords,
      estimatedBackupBytes: Math.round((databaseBytes + mediaBytes) * 0.72) + 4096,
      history,
    };
  } catch {
    return {
      lastBackupAt: null,
      databaseBytes: 0,
      mediaBytes: 0,
      mediaFilesCount: 0,
      totalRecords: 0,
      estimatedBackupBytes: 0,
      history: [],
    };
  }
}

export function getAppVersionForBackup(): string {
  return CURRENT_APP_VERSION;
}
