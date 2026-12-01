import { SQLiteDatabase } from 'expo-sqlite';
import { Database } from '../database/database';
import { Migrations } from '../database/migrations';
import { UserRepository } from '../database/repositories/userRepository';
import { TaskRepository } from '../database/repositories/taskRepository';
import { EventRepository } from '../database/repositories/eventRepository';
import { ExpenseRepository } from '../database/repositories/expenseRepository';
import { FinanceRepository } from '../database/repositories/financeRepository';
import { UrlRepository } from '../database/repositories/urlRepository';
import { NotificationRepository } from '../database/repositories/notificationRepository';
import { SettingsRepository } from '../database/repositories/settingsRepository';
import { AttachmentRepository } from '../database/repositories/attachmentRepository';
import { NoteRepository } from '../database/repositories/noteRepository';
import { SecurityService } from './securityService';
import { FileStorage } from '../storage/fileStorage';
import { WorkspaceData } from '../types';
import {
  CompleteWorkspaceSnapshot,
  RestoreMode,
  RestoreProgressEvent,
} from './backup/backupManifest';
import { ValidatedBackupInspection } from './backup/backupValidation.service';
import { restoreMediaFromZip } from './backup/mediaRestore.service';
import { rewriteSnapshotMediaReferences } from './backup/pathMigration.service';
import { rescheduleNotificationsAfterRestore } from './backup/notificationRestore.service';
import { BackupService } from './backupService';

export interface RestoreResult {
  success: boolean;
  imported: {
    tasks: number;
    events: number;
    expenses: number;
    budgets?: number;
    subscriptions?: number;
    savingsGoals?: number;
    urls: number;
    notes: number;
    notebooks?: number;
    notifications: number;
    attachments?: number;
    mediaFiles?: number;
  };
  skippedDuplicates?: number;
  safetyBackupUri?: string;
  rescheduledNotifications?: number;
  error?: string;
}

function normalizeSnapshot(incoming: WorkspaceData | CompleteWorkspaceSnapshot): CompleteWorkspaceSnapshot {
  const s = incoming as CompleteWorkspaceSnapshot;
  return {
    user: s.user || null,
    tasks: s.tasks || [],
    taskActivity: s.taskActivity || [],
    events: s.events || [],
    expenses: s.expenses || [],
    financialAccounts: s.financialAccounts || [],
    budgets: s.budgets || [],
    categoryBudgets: s.categoryBudgets || [],
    subscriptions: s.subscriptions || [],
    subscriptionPayments: s.subscriptionPayments || [],
    savingsGoals: s.savingsGoals || [],
    savingsContributions: s.savingsContributions || [],
    financialPreferences: s.financialPreferences || {},
    notes: s.notes || [],
    notebooks: s.notebooks || [],
    noteCategories: s.noteCategories || [],
    noteTemplates: s.noteTemplates || [],
    noteRevisions: s.noteRevisions || [],
    editorPreferences: s.editorPreferences || {},
    urls: s.urls || [],
    notifications: s.notifications || [],
    settings: s.settings,
    attachments: s.attachments || [],
    inlineWebMedia: s.inlineWebMedia,
  };
}

function isIncomingNewer(incomingTs?: string, existingTs?: string): boolean {
  if (!incomingTs) return false;
  if (!existingTs) return true;
  return incomingTs > existingTs;
}

async function clearExtendedTables(db: SQLiteDatabase): Promise<void> {
  const extendedTables = [
    'task_activity',
    'financial_accounts',
    'budgets',
    'category_budgets',
    'subscriptions',
    'subscription_payments',
    'savings_goals',
    'savings_contributions',
    'financial_preferences',
    'notebooks',
    'note_categories',
    'note_templates',
    'note_revisions',
    'editor_preferences',
  ];
  for (const tbl of extendedTables) {
    try {
      await db.runAsync(`DELETE FROM ${tbl};`);
    } catch {
      // Ignore if table doesn't exist yet on an unexpected older DB
    }
  }
}

async function upsertBudgetAndChildren(snapshot: CompleteWorkspaceSnapshot): Promise<{
  budgetsCount: number;
  catBudgetsCount: number;
}> {
  let budgetsCount = 0;
  let catBudgetsCount = 0;
  const catByBudget = new Map<string, any[]>();

  for (const cb of snapshot.categoryBudgets || []) {
    const arr = catByBudget.get(cb.budgetId) || [];
    arr.push({
      category: cb.category,
      limitPaise: cb.limitPaise,
      alertThreshold: cb.alertThreshold ?? 80,
    });
    catByBudget.set(cb.budgetId, arr);
    catBudgetsCount++;
  }

  for (const b of snapshot.budgets || []) {
    await FinanceRepository.saveMonthlyBudgetWithCategories(b, catByBudget.get(b.id) || []);
    budgetsCount++;
  }

  return { budgetsCount, catBudgetsCount };
}

export const RestoreService = {
  /**
   * Full orchestrated cross-device restore from a validated ZIP/JSON backup inspection.
   * Handles automatic pre-restore safety snapshot, media extraction, SHA-256 verification,
   * relative->device path migration, schema migrations, rollback on failure, and notification rescheduling.
   */
  async executeRestore(params: {
    inspection: ValidatedBackupInspection;
    mode: RestoreMode;
    onProgress?: (event: RestoreProgressEvent) => void;
  }): Promise<RestoreResult> {
    const { inspection, mode, onProgress } = params;
    const report = (
      stage: RestoreProgressEvent['stage'],
      label: string,
      progress: number,
      detail?: string
    ) => {
      onProgress?.({ stage, label, progress, detail });
    };

    try {
      report('validating', 'Validating backup', 10, 'Checking backup manifest & integrity...');
      if (!inspection.success || !inspection.snapshot) {
        return {
          success: false,
          imported: { tasks: 0, events: 0, expenses: 0, urls: 0, notes: 0, notifications: 0 },
          error: inspection.error || 'Backup validation failed.',
        };
      }

      let safetyBackupUri: string | undefined;
      if (mode === 'replace') {
        report('preparing_db', 'Preparing database', 22, 'Creating automatic safety backup...');
        try {
          const safetyRes = await BackupService.exportCompleteZipArchive({
            mode: 'data_only',
            silentSaveOnly: true,
            fileNameOverride: `AgendaX_PreRestore_Safety_${Date.now()}.zip`,
          });
          if (safetyRes.success) {
            safetyBackupUri = safetyRes.fileUri;
          }
        } catch (safetyErr) {
          console.warn('[RestoreService] Pre-restore safety snapshot warning:', safetyErr);
        }
      } else {
        report('preparing_db', 'Preparing database', 22, 'Preparing merge workspace index...');
      }

      let restoredMediaCount = 0;
      const pathMap = new Map<string, string>();
      let webMediaCache: Record<string, { mimeType: string; base64: string }> = {};

      if (inspection.zip) {
        report('restoring_media', 'Restoring media files', 38, 'Extracting images, drawings & audio...');
        const mediaRes = await restoreMediaFromZip(
          inspection.zip,
          inspection.expectedChecksums,
          (done, total) => {
            if (total > 0) {
              const pct = 38 + Math.round((done / total) * 18);
              report('restoring_media', 'Restoring media files', pct, `${done} of ${total} assets restored`);
            }
          }
        );
        restoredMediaCount = mediaRes.restoredCount;
        webMediaCache = {
          ...(inspection.snapshot.inlineWebMedia || {}),
          ...mediaRes.webMediaCache,
        };
        for (const p of mediaRes.restoredPaths) {
          pathMap.set(p, p);
        }
      } else if (inspection.snapshot.inlineWebMedia) {
        webMediaCache = inspection.snapshot.inlineWebMedia;
      }

      report('updating_paths', 'Updating file references', 60, 'Migrating device-local URIs...');
      const normalized = normalizeSnapshot(inspection.snapshot);
      const migratedSnapshot = rewriteSnapshotMediaReferences(normalized, pathMap, webMediaCache);

      report('restoring_records', 'Restoring records', 74, 'Committing tables atomically to SQLite...');
      const res =
        mode === 'replace'
          ? await this.replaceWorkspaceData(migratedSnapshot)
          : await this.mergeWorkspaceData(migratedSnapshot);

      if (!res.success) {
        await FileStorage.cleanTempDirectory();
        return res;
      }

      report('restoring_preferences', 'Restoring preferences', 86, 'Applying theme & editor settings...');
      const db = await Database.getDatabaseAsync();
      await Migrations.runSchemaMigrations(db);

      report('rebuilding_notifications', 'Rebuilding local notifications', 93, 'Scheduling active reminders...');
      const notifStats = await rescheduleNotificationsAfterRestore(
        migratedSnapshot.settings?.reminderSound
      );

      await FileStorage.cleanTempDirectory();
      report('completed', 'Restore completed', 100, 'Workspace restored cleanly.');

      return {
        ...res,
        safetyBackupUri,
        imported: {
          ...res.imported,
          mediaFiles: restoredMediaCount,
        },
        rescheduledNotifications:
          notifStats.rescheduledTasks +
          notifStats.rescheduledEvents +
          notifStats.rescheduledSubscriptions,
      };
    } catch (e: any) {
      await FileStorage.cleanTempDirectory();
      console.error('[RestoreService] executeRestore failed:', e);
      return {
        success: false,
        imported: { tasks: 0, events: 0, expenses: 0, urls: 0, notes: 0, notifications: 0 },
        error: e?.message || 'Workspace restore failed safely; existing data was left intact.',
      };
    }
  },

  async mergeWorkspaceData(incoming: WorkspaceData | CompleteWorkspaceSnapshot): Promise<RestoreResult> {
    const snap = normalizeSnapshot(incoming);
    const counts = {
      tasks: 0,
      events: 0,
      expenses: 0,
      budgets: 0,
      subscriptions: 0,
      savingsGoals: 0,
      urls: 0,
      notes: 0,
      notebooks: 0,
      notifications: 0,
      attachments: 0,
    };
    let skipped = 0;

    try {
      await Database.withTransactionAsync(async () => {
        const currentUser = await UserRepository.getUser();
        if (!currentUser && snap.user) {
          await UserRepository.setUser(snap.user);
        }

        // Tasks (ID + updatedAt merge)
        const existingTaskMap = new Map((await TaskRepository.getAllTasks()).map((t) => [t.id, t]));
        const tasksToInsert: any[] = [];
        for (const task of snap.tasks) {
          const existing = existingTaskMap.get(task.id);
          if (!existing) {
            tasksToInsert.push(task);
            counts.tasks++;
          } else if (isIncomingNewer(task.updatedAt, existing.updatedAt)) {
            await TaskRepository.updateTask(task);
            counts.tasks++;
          } else {
            skipped++;
          }
        }
        if (tasksToInsert.length > 0) {
          await TaskRepository.bulkInsertTasks(tasksToInsert);
        }

        // Events
        const existingEventMap = new Map((await EventRepository.getAllEvents()).map((e) => [e.id, e]));
        const eventsToInsert: any[] = [];
        for (const evt of snap.events) {
          const existing = existingEventMap.get(evt.id);
          if (!existing) {
            eventsToInsert.push(evt);
            counts.events++;
          } else if (isIncomingNewer(evt.updatedAt, existing.updatedAt)) {
            await EventRepository.updateEvent(evt);
            counts.events++;
          } else {
            skipped++;
          }
        }
        if (eventsToInsert.length > 0) {
          await EventRepository.bulkInsertEvents(eventsToInsert);
        }

        // Expenses
        const existingExpMap = new Map((await ExpenseRepository.getAllExpenses()).map((e) => [e.id, e]));
        const expsToInsert: any[] = [];
        for (const exp of snap.expenses) {
          const existing = existingExpMap.get(exp.id);
          if (!existing) {
            expsToInsert.push(exp);
            counts.expenses++;
          } else if (isIncomingNewer(exp.updatedAt, existing.updatedAt)) {
            await ExpenseRepository.updateExpense(exp);
            counts.expenses++;
          } else {
            skipped++;
          }
        }
        if (expsToInsert.length > 0) {
          await ExpenseRepository.bulkInsertExpenses(expsToInsert);
        }

        // Financial Accounts
        const existingAccountIds = new Set((await FinanceRepository.getAllAccounts()).map((a) => a.id));
        for (const acc of snap.financialAccounts || []) {
          if (!existingAccountIds.has(acc.id)) {
            await FinanceRepository.upsertAccount(acc);
          } else {
            skipped++;
          }
        }

        // Monthly Budgets (deduplicated by year + month)
        const existingBudgets = await FinanceRepository.getAllBudgets();
        const existingYmSet = new Set(existingBudgets.map((b) => `${b.year}-${b.month}`));
        const existingBudgetIds = new Set(existingBudgets.map((b) => b.id));
        const catByBudget = new Map<string, any[]>();
        for (const cb of snap.categoryBudgets || []) {
          const arr = catByBudget.get(cb.budgetId) || [];
          arr.push({
            category: cb.category,
            limitPaise: cb.limitPaise,
            alertThreshold: cb.alertThreshold ?? 80,
          });
          catByBudget.set(cb.budgetId, arr);
        }
        for (const b of snap.budgets || []) {
          const ymKey = `${b.year}-${b.month}`;
          if (!existingBudgetIds.has(b.id) && !existingYmSet.has(ymKey)) {
            await FinanceRepository.saveMonthlyBudgetWithCategories(b, catByBudget.get(b.id) || []);
            counts.budgets++;
          } else {
            skipped++;
          }
        }

        // Subscriptions & Payments (deduplicated by id + occurrenceKey)
        const existingSubIds = new Set((await FinanceRepository.getAllSubscriptions()).map((s) => s.id));
        for (const sub of snap.subscriptions || []) {
          if (!existingSubIds.has(sub.id)) {
            await FinanceRepository.upsertSubscription(sub);
            counts.subscriptions++;
          } else {
            skipped++;
          }
        }
        for (const pay of snap.subscriptionPayments || []) {
          await FinanceRepository.insertSubscriptionPayment(pay);
        }

        // Savings Goals & Contributions
        const existingGoalIds = new Set((await FinanceRepository.getAllSavingsGoals()).map((g) => g.id));
        for (const goal of snap.savingsGoals || []) {
          if (!existingGoalIds.has(goal.id)) {
            await FinanceRepository.upsertSavingsGoal(goal);
            counts.savingsGoals++;
          } else {
            skipped++;
          }
        }
        const existingContribIds = new Set(
          (await FinanceRepository.getAllSavingsContributions()).map((c) => c.id)
        );
        for (const c of snap.savingsContributions || []) {
          if (!existingContribIds.has(c.id)) {
            await FinanceRepository.addSavingsContribution(c);
          }
        }

        // URLs
        const existingUrlIds = new Set((await UrlRepository.getAllUrls()).map((u) => u.id));
        const urlsToInsert: any[] = [];
        for (const u of snap.urls) {
          if (existingUrlIds.has(u.id)) skipped++;
          else {
            urlsToInsert.push(u);
            counts.urls++;
          }
        }
        if (urlsToInsert.length > 0) {
          await UrlRepository.bulkInsertUrls(urlsToInsert);
        }

        // Notebooks, Categories, Templates & Notes (with ID + updatedAt preservation)
        const existingNbIds = new Set((await NoteRepository.getAllNotebooks()).map((n) => n.id));
        for (const nb of snap.notebooks || []) {
          if (!existingNbIds.has(nb.id)) {
            await NoteRepository.upsertNotebook(nb);
            counts.notebooks++;
          } else {
            skipped++;
          }
        }
        const existingCatIds = new Set((await NoteRepository.getCustomCategories()).map((c) => c.id));
        for (const c of snap.noteCategories || []) {
          if (!existingCatIds.has(c.id)) {
            await NoteRepository.upsertCustomCategory(c);
          }
        }
        const existingTplIds = new Set((await NoteRepository.getCustomTemplates()).map((t) => t.id));
        for (const tpl of snap.noteTemplates || []) {
          if (!existingTplIds.has(tpl.id)) {
            await NoteRepository.saveCustomTemplate(tpl);
          }
        }

        const existingNoteMap = new Map((await NoteRepository.getAllNotes()).map((n) => [n.id, n]));
        const notesToInsert: any[] = [];
        for (const n of snap.notes) {
          const existing = existingNoteMap.get(n.id);
          if (!existing) {
            notesToInsert.push(n);
            counts.notes++;
          } else if (isIncomingNewer(n.updatedAt, existing.updatedAt)) {
            await NoteRepository.updateNote(n);
            counts.notes++;
          } else {
            skipped++;
          }
        }
        if (notesToInsert.length > 0) {
          await NoteRepository.bulkInsertNotes(notesToInsert);
        }

        for (const rev of snap.noteRevisions || []) {
          await NoteRepository.insertRevision(rev.noteId, {
            id: rev.id,
            title: rev.title,
            contentPreview: rev.contentPreview || '',
            snapshotJson: rev.snapshotJson,
            savedAt: rev.savedAt,
          });
        }

        // Notifications & Attachments
        const existingNotifIds = new Set(
          (await NotificationRepository.getAllNotifications()).map((n) => n.id)
        );
        const notifsToInsert = snap.notifications.filter((n) => !existingNotifIds.has(n.id));
        if (notifsToInsert.length > 0) {
          await NotificationRepository.bulkInsertNotifications(notifsToInsert);
          counts.notifications = notifsToInsert.length;
        }

        const existingAttIds = new Set(
          (await AttachmentRepository.getAllAttachments()).map((a) => a.id)
        );
        const attsToInsert = snap.attachments.filter((a) => !existingAttIds.has(a.id));
        if (attsToInsert.length > 0) {
          await AttachmentRepository.bulkInsertAttachments(attsToInsert);
          counts.attachments = attsToInsert.length;
        }

        if (snap.settings?.security) {
          const currentSecurity = await SecurityService.loadSecuritySettings();
          const mergedLocked = Array.from(
            new Set([...currentSecurity.lockedPages, ...(snap.settings.security.lockedPages || [])])
          );
          await SecurityService.saveSecuritySettings({
            ...currentSecurity,
            lockedPages: mergedLocked,
          });
        }
      });

      return {
        success: true,
        imported: counts,
        skippedDuplicates: skipped,
      };
    } catch (e: any) {
      console.error('[RestoreService] Merge failed:', e);
      return {
        success: false,
        imported: counts,
        error: e?.message || 'Merge failed',
      };
    }
  },

  async replaceWorkspaceData(incoming: WorkspaceData | CompleteWorkspaceSnapshot): Promise<RestoreResult> {
    const snap = normalizeSnapshot(incoming);
    const counts = {
      tasks: snap.tasks.length,
      events: snap.events.length,
      expenses: snap.expenses.length,
      budgets: snap.budgets?.length || 0,
      subscriptions: snap.subscriptions?.length || 0,
      savingsGoals: snap.savingsGoals?.length || 0,
      urls: snap.urls.length,
      notes: snap.notes.length,
      notebooks: snap.notebooks?.length || 0,
      notifications: snap.notifications.length,
      attachments: snap.attachments.length,
    };

    try {
      await Database.withTransactionAsync(async (db) => {
        await UserRepository.setUser(null);
        await TaskRepository.clearAllTasks();
        await EventRepository.clearAllEvents();
        await ExpenseRepository.clearAllExpenses();
        await UrlRepository.clearAllUrls();
        await NoteRepository.clearAllNotes();
        await NotificationRepository.clearAllNotifications();
        await AttachmentRepository.clearAllAttachments();
        await clearExtendedTables(db);

        if (snap.user) {
          await UserRepository.setUser(snap.user);
        }
        if (snap.tasks.length) {
          await TaskRepository.bulkInsertTasks(snap.tasks);
        }
        for (const act of snap.taskActivity || []) {
          await TaskRepository.insertActivity(act);
        }
        if (snap.events.length) {
          await EventRepository.bulkInsertEvents(snap.events);
        }
        if (snap.expenses.length) {
          await ExpenseRepository.bulkInsertExpenses(snap.expenses);
        }
        for (const acc of snap.financialAccounts || []) {
          await FinanceRepository.upsertAccount(acc);
        }
        await upsertBudgetAndChildren(snap);
        for (const sub of snap.subscriptions || []) {
          await FinanceRepository.upsertSubscription(sub);
        }
        for (const pay of snap.subscriptionPayments || []) {
          await FinanceRepository.insertSubscriptionPayment(pay);
        }
        for (const goal of snap.savingsGoals || []) {
          await FinanceRepository.upsertSavingsGoal(goal);
        }
        for (const contrib of snap.savingsContributions || []) {
          await FinanceRepository.addSavingsContribution(contrib);
        }
        for (const [k, v] of Object.entries(snap.financialPreferences || {})) {
          await FinanceRepository.setPreference(k, v);
        }
        if (snap.urls.length) {
          await UrlRepository.bulkInsertUrls(snap.urls);
        }
        for (const nb of snap.notebooks || []) {
          await NoteRepository.upsertNotebook(nb);
        }
        for (const cat of snap.noteCategories || []) {
          await NoteRepository.upsertCustomCategory(cat);
        }
        for (const tpl of snap.noteTemplates || []) {
          await NoteRepository.saveCustomTemplate(tpl);
        }
        if (snap.notes.length) {
          await NoteRepository.bulkInsertNotes(snap.notes);
        }
        for (const rev of snap.noteRevisions || []) {
          await NoteRepository.insertRevision(rev.noteId, {
            id: rev.id,
            title: rev.title,
            contentPreview: rev.contentPreview || '',
            snapshotJson: rev.snapshotJson,
            savedAt: rev.savedAt,
          });
        }
        for (const [k, v] of Object.entries(snap.editorPreferences || {})) {
          await NoteRepository.setEditorPreference(k, v);
        }
        if (snap.notifications.length) {
          await NotificationRepository.bulkInsertNotifications(snap.notifications);
        }
        if (snap.settings) {
          await SettingsRepository.setAllSettings(snap.settings);
          if (snap.settings.security) {
            await SecurityService.saveSecuritySettings({
              ...snap.settings.security,
              biometricsEnabled: false,
            });
          }
        }
        if (snap.attachments.length) {
          await AttachmentRepository.bulkInsertAttachments(snap.attachments);
        }
      });

      return {
        success: true,
        imported: counts,
      };
    } catch (e: any) {
      console.error('[RestoreService] Replace failed:', e);
      return {
        success: false,
        imported: { tasks: 0, events: 0, expenses: 0, urls: 0, notes: 0, notifications: 0, attachments: 0 },
        error: e?.message || 'Replace restore failed',
      };
    }
  },
};
