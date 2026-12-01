import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import JSZip from 'jszip';
import { WorkspaceData } from '../types';
import { FileStorage } from '../storage/fileStorage';
import { Encryption } from '../storage/encryption';
import {
  BackupMode,
  BackupProgressEvent,
  CompleteWorkspaceSnapshot,
  CURRENT_BACKUP_FORMAT_VERSION,
  ManifestFileChecksum,
  PortableBackupManifest,
  SUPPORTED_BACKUP_FEATURES,
} from './backup/backupManifest';
import {
  captureCompleteDatabaseSnapshot,
  getAppVersionForBackup,
  getBackupHistory,
  getWorkspaceStorageStats,
  recordBackupHistory,
} from './backup/databaseSnapshot.service';
import { collectWorkspaceMedia } from './backup/mediaCollector.service';
import {
  encryptBytesWithPassword,
  encryptJsonWithPassword,
  sha256Bytes,
  sha256Text,
} from './backup/fileIntegrity.service';
import {
  readBinarySource,
  validateAndInspectZipArchive,
  ValidatedBackupInspection,
} from './backup/backupValidation.service';

export interface CompleteExportOptions {
  mode?: BackupMode;
  password?: string;
  onProgress?: (event: BackupProgressEvent) => void;
  cancelledRef?: { current: boolean };
  silentSaveOnly?: boolean;
  fileNameOverride?: string;
}

export interface BackupExportResult {
  success: boolean;
  fileName?: string;
  fileUri?: string;
  archiveBytes?: number;
  manifest?: PortableBackupManifest;
  message?: string;
  error?: string;
}

function assertNotCancelled(cancelledRef?: { current: boolean }): void {
  if (cancelledRef?.current) {
    throw new Error('Backup cancelled by user.');
  }
}

export const BackupService = {
  /**
   * Generates a complete structured v2 JSON backup payload (also used for quick JSON export).
   */
  generateBackupPayload(workspace: WorkspaceData): any {
    const rawData = {
      user: workspace.user,
      tasks: workspace.tasks || [],
      taskActivity: workspace.taskActivity || [],
      events: workspace.events || [],
      expenses: workspace.expenses || [],
      financialAccounts: workspace.financialAccounts || [],
      budgets: workspace.budgets || [],
      categoryBudgets: workspace.categoryBudgets || [],
      subscriptions: workspace.subscriptions || [],
      subscriptionPayments: workspace.subscriptionPayments || [],
      savingsGoals: workspace.savingsGoals || [],
      savingsContributions: workspace.savingsContributions || [],
      financialPreferences: workspace.financialPreferences || {},
      urls: workspace.urls || [],
      notes: workspace.notes || [],
      notebooks: workspace.notebooks || [],
      noteCategories: workspace.noteCategories || [],
      noteTemplates: workspace.noteTemplates || [],
      noteRevisions: workspace.noteRevisions || [],
      editorPreferences: workspace.editorPreferences || {},
      notifications: workspace.notifications || [],
      settings: workspace.settings,
      attachments: workspace.attachments || [],
    };

    const encryptedData = Encryption.encryptVault(rawData);

    return {
      version: '2.0',
      app: 'AgendaX',
      vaultVersion: 2,
      isEncrypted: true,
      exportedAt: new Date().toISOString(),
      workspaceId: workspace.user?.id || 'UNKNOWN',
      encryptedPayload: encryptedData,
    };
  },

  async exportBackup(
    _workspace?: WorkspaceData
  ): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const { snapshot } = await captureCompleteDatabaseSnapshot();
      const payload = this.generateBackupPayload(snapshot as unknown as WorkspaceData);
      const jsonString = JSON.stringify(payload, null, 2);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName = `AgendaX_DataBackup_${snapshot.user?.id || 'workspace'}_${timestamp}.json`;

      if (Platform.OS === 'web') {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        return { success: true, message: 'Complete workspace JSON backup downloaded!' };
      }

      await FileStorage.ensureDirectoriesAsync();
      const backupsDir = FileStorage.getBackupsDirectory();
      const file = new File(backupsDir, fileName);
      if (!file.exists) {
        file.create({ intermediates: true, overwrite: true });
      }
      file.write(jsonString);

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Save AgendaX JSON Backup',
          UTI: 'public.json',
        });
        return { success: true, message: 'Backup file ready to save/share' };
      }
      return { success: true, message: `Backup saved to ${file.uri}` };
    } catch (e: any) {
      console.error('[BackupService] JSON export failed:', e);
      return { success: false, error: e?.message || 'Failed to export backup file' };
    }
  },

  /**
   * Builds and exports a complete portable AgendaX ZIP archive:
   * - Flush open note autosaves + WAL checkpoint + PRAGMA integrity_check
   * - Consistent SQLite binary snapshot (`database/agendax.sqlite`) + complete relational JSON (`database/workspace.json`)
   * - Portable settings (`settings/preferences.json`)
   * - Deduplicated physical media & documents under `media/` and `documents/`
   * - Real SHA-256 checksums in `manifest.json`
   * - Optional user password encryption (PBKDF2 + AES-256-GCM / authenticated HMAC stream)
   */
  async exportCompleteZipArchive(options: CompleteExportOptions = {}): Promise<BackupExportResult> {
    const mode: BackupMode = options.mode || 'complete';
    const password = options.password?.trim() || '';
    const isPasswordProtected = password.length > 0;
    const report = (
      stage: BackupProgressEvent['stage'],
      label: string,
      progress: number,
      detail?: string
    ) => {
      options.onProgress?.({ stage, label, progress, detail });
    };

    try {
      assertNotCancelled(options.cancelledRef);
      report('preparing_db', 'Preparing database', 10, 'Flushing autosaves & checking SQLite integrity...');

      const { snapshot, sqliteBytes, schemaVersion, recordCounts } =
        await captureCompleteDatabaseSnapshot();
      assertNotCancelled(options.cancelledRef);

      report(
        'collecting_records',
        'Collecting application records',
        28,
        `${Object.values(recordCounts).reduce((s, n) => s + n, 0)} records indexed`
      );

      let mediaEntriesCount = 0;
      let totalMediaBytes = 0;
      const manifestFiles: ManifestFileChecksum[] = [];
      let snapshotForArchive: CompleteWorkspaceSnapshot = snapshot;

      const zip = new JSZip();

      if (mode === 'complete') {
        report('collecting_media', 'Collecting media files', 45, 'Scanning photos, drawings & documents...');
        const collected = await collectWorkspaceMedia(snapshot, (done, total) => {
          if (total > 0) {
            const pct = 45 + Math.round((done / total) * 20);
            report('collecting_media', 'Collecting media files', pct, `${done} of ${total} files processed`);
          }
        });
        assertNotCancelled(options.cancelledRef);

        mediaEntriesCount = collected.entries.length;
        totalMediaBytes = collected.totalBytes;

        // Normalize absolute device URIs to portable relative paths inside archive JSON
        const normalizeRef = (raw?: string): string | undefined => {
          if (!raw) return raw;
          return collected.pathMap.get(raw) || raw;
        };

        snapshotForArchive = {
          ...snapshot,
          user: snapshot.user
            ? { ...snapshot.user, avatarUri: normalizeRef(snapshot.user.avatarUri) }
            : null,
          tasks: snapshot.tasks.map((t) => ({ ...t, mediaUri: normalizeRef(t.mediaUri), notificationId: undefined })),
          events: snapshot.events.map((e) => ({ ...e, imageUri: normalizeRef(e.imageUri), notificationId: undefined })),
          expenses: snapshot.expenses.map((ex) => ({ ...ex, receiptUri: normalizeRef(ex.receiptUri) })),
          subscriptions: snapshot.subscriptions.map((sub) => ({
            ...sub,
            customIconUri: normalizeRef(sub.customIconUri),
            notificationId: undefined,
          })),
          urls: snapshot.urls.map((u) => ({ ...u, previewImageUri: normalizeRef(u.previewImageUri) })),
          notes: snapshot.notes.map((n) => ({
            ...n,
            attachments: Array.isArray(n.attachments)
              ? n.attachments.map((att: any) => ({ ...att, uri: normalizeRef(att.uri) || att.uri }))
              : n.attachments,
          })),
          attachments: snapshot.attachments.map((a) => ({
            ...a,
            relativePath: collected.pathMap.get(a.relativePath) || a.relativePath,
          })),
          inlineWebMedia:
            Object.keys(collected.inlineWebMedia).length > 0 ? collected.inlineWebMedia : undefined,
        };

        // Add each deduplicated physical media/document binary into ZIP
        for (const entry of collected.entries) {
          assertNotCancelled(options.cancelledRef);
          zip.file(entry.relativePath, entry.bytes, { binary: true });
        }
        manifestFiles.push(...collected.dedupedFiles);
      }

      report('compressing', 'Compressing backup', 70, 'Packaging SQLite snapshot & workspace assets...');
      assertNotCancelled(options.cancelledRef);

      const preferencesObj = {
        exportedAt: new Date().toISOString(),
        appVersion: getAppVersionForBackup(),
        settings: snapshotForArchive.settings,
        financialPreferences: snapshotForArchive.financialPreferences,
        editorPreferences: snapshotForArchive.editorPreferences,
      };

      let dbJsonPath = 'database/workspace.json';
      let dbSnapshotPath = 'database/agendax.sqlite';
      let prefsPath = 'settings/preferences.json';
      let usedAlg: PortableBackupManifest['encryptionAlgorithm'] = 'none';

      if (isPasswordProtected) {
        dbJsonPath = 'database/workspace.json.enc';
        dbSnapshotPath = 'database/agendax.sqlite.enc';
        prefsPath = 'settings/preferences.json.enc';

        const encDbJson = await encryptJsonWithPassword(snapshotForArchive, password);
        zip.file(dbJsonPath, encDbJson);
        manifestFiles.push({
          relativePath: dbJsonPath,
          size: encDbJson.length,
          sha256: await sha256Text(encDbJson),
        });

        if (sqliteBytes.length > 0) {
          const encSqliteEnv = await encryptBytesWithPassword(sqliteBytes, password);
          const encSqliteStr = JSON.stringify(encSqliteEnv, null, 2);
          usedAlg = encSqliteEnv.algorithm;
          zip.file(dbSnapshotPath, encSqliteStr);
          manifestFiles.push({
            relativePath: dbSnapshotPath,
            size: encSqliteStr.length,
            sha256: await sha256Text(encSqliteStr),
          });
        }

        const encPrefs = await encryptJsonWithPassword(preferencesObj, password);
        zip.file(prefsPath, encPrefs);
        manifestFiles.push({
          relativePath: prefsPath,
          size: encPrefs.length,
          sha256: await sha256Text(encPrefs),
        });
      } else {
        const dbJsonStr = JSON.stringify(snapshotForArchive, null, 2);
        zip.file(dbJsonPath, dbJsonStr);
        manifestFiles.push({
          relativePath: dbJsonPath,
          size: dbJsonStr.length,
          sha256: await sha256Text(dbJsonStr),
        });

        if (sqliteBytes.length > 0) {
          zip.file(dbSnapshotPath, sqliteBytes, { binary: true });
          manifestFiles.push({
            relativePath: dbSnapshotPath,
            size: sqliteBytes.byteLength,
            sha256: await sha256Bytes(sqliteBytes),
          });
        }

        const prefsStr = JSON.stringify(preferencesObj, null, 2);
        zip.file(prefsPath, prefsStr);
        manifestFiles.push({
          relativePath: prefsPath,
          size: prefsStr.length,
          sha256: await sha256Text(prefsStr),
        });
      }

      const manifest: PortableBackupManifest = {
        app: 'AgendaX',
        formatVersion: CURRENT_BACKUP_FORMAT_VERSION,
        backupVersion: CURRENT_BACKUP_FORMAT_VERSION,
        appVersion: getAppVersionForBackup(),
        schemaVersion,
        backupMode: mode,
        createdAt: new Date().toISOString(),
        workspaceId: snapshot.user?.id || 'AGX-LOCAL',
        workspaceUserName: snapshot.user?.name || 'Workspace User',
        isPasswordEncrypted: isPasswordProtected,
        encryptionAlgorithm: usedAlg,
        databaseSnapshotPath: dbSnapshotPath,
        databaseJsonPath: dbJsonPath,
        preferencesPath: prefsPath,
        mediaDirectory: 'media/',
        documentsDirectory: 'documents/',
        recordCounts,
        mediaFileCount: mediaEntriesCount,
        totalMediaBytes,
        files: manifestFiles,
        supportedFeatures: SUPPORTED_BACKUP_FEATURES,
      };
      zip.file('manifest.json', JSON.stringify(manifest, null, 2));

      const zipBytes = await zip.generateAsync(
        {
          type: 'uint8array',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 },
        },
        (meta) => {
          assertNotCancelled(options.cancelledRef);
          const pct = 70 + Math.round((meta.percent / 100) * 18);
          report('compressing', 'Compressing backup', pct, `${Math.round(meta.percent)}% compressed`);
        }
      );

      assertNotCancelled(options.cancelledRef);
      report('verifying', 'Verifying archive', 92, 'Validating ZIP manifest & integrity...');

      // Verify generated archive is readable before finalizing
      const verifyZip = await JSZip.loadAsync(zipBytes);
      if (!verifyZip.file('manifest.json')) {
        throw new Error('Archive verification failed: manifest.json missing from generated ZIP.');
      }

      const datePart = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName =
        options.fileNameOverride ||
        `AgendaX_Backup_${mode === 'data_only' ? 'DataOnly_' : ''}${datePart}.zip`;

      const totalRecordsCount = Object.values(recordCounts).reduce((s, n) => s + n, 0);

      if (!options.silentSaveOnly) {
        await recordBackupHistory({
          id: `bkp_${Date.now()}`,
          fileName,
          createdAt: manifest.createdAt,
          mode,
          encrypted: isPasswordProtected,
          totalRecords: totalRecordsCount,
          mediaFilesCount: mediaEntriesCount,
          archiveBytes: zipBytes.byteLength,
          platform: Platform.OS,
        });
      }

      if (Platform.OS === 'web') {
        if (!options.silentSaveOnly) {
          const bufCopy = new Uint8Array(zipBytes.byteLength);
          bufCopy.set(zipBytes);
          const blob = new Blob([bufCopy.buffer], { type: 'application/zip' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);
        }
        report('completed', 'Backup completed', 100, fileName);
        return {
          success: true,
          fileName,
          archiveBytes: zipBytes.byteLength,
          manifest,
          message: `${mode === 'complete' ? 'Complete' : 'Data-Only'} ZIP backup created (${(zipBytes.byteLength / 1024).toFixed(1)} KB).`,
        };
      }

      await FileStorage.ensureDirectoriesAsync();
      const backupsDir = FileStorage.getBackupsDirectory();
      const destFile = new File(backupsDir, fileName);
      if (!destFile.exists) {
        destFile.create({ intermediates: true, overwrite: true });
      }
      destFile.write(zipBytes);

      if (!options.silentSaveOnly) {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(destFile.uri, {
            mimeType: 'application/zip',
            dialogTitle: 'Save AgendaX Backup ZIP',
            UTI: 'public.zip-archive',
          });
        }
      }

      report('completed', 'Backup completed', 100, destFile.uri);
      return {
        success: true,
        fileName,
        fileUri: destFile.uri,
        archiveBytes: zipBytes.byteLength,
        manifest,
        message: options.silentSaveOnly
          ? `Safety backup saved to ${destFile.uri}`
          : 'Complete ZIP backup archive created and ready!',
      };
    } catch (e: any) {
      console.error('[BackupService] Complete ZIP export failed:', e);
      return {
        success: false,
        error: e?.message || 'Failed to create complete ZIP backup archive',
      };
    }
  },

  /** Backwards-compatible wrapper used across existing WorkspaceContext callers */
  async exportZipBackup(_workspace?: WorkspaceData): Promise<{ success: boolean; message?: string; error?: string }> {
    const res = await this.exportCompleteZipArchive({ mode: 'complete' });
    return {
      success: res.success,
      message: res.message,
      error: res.error,
    };
  },

  /**
   * Opens system file picker for `.zip` or `.json` backups and returns structured inspection
   * (including password challenge if archive is encrypted).
   */
  async pickBackupArchive(): Promise<{
    success: boolean;
    cancelled?: boolean;
    isZip?: boolean;
    uri?: string;
    webFile?: any;
    fileName?: string;
    jsonText?: string;
    inspection?: ValidatedBackupInspection;
    error?: string;
  }> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/zip', 'application/x-zip-compressed', 'application/json', 'text/json', '*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return { success: false, cancelled: true, error: 'File selection cancelled' };
      }

      const fileAsset = result.assets[0];
      const fileName = fileAsset.name || 'backup';
      const lower = fileName.toLowerCase();
      const webFile = Platform.OS === 'web' ? (fileAsset as any).file : undefined;

      if (lower.endsWith('.zip')) {
        const zipBytes = await readBinarySource(fileAsset.uri, webFile);
        const inspection = await validateAndInspectZipArchive(zipBytes);
        return {
          success: inspection.success || Boolean(inspection.requiresPassword),
          isZip: true,
          uri: fileAsset.uri,
          webFile,
          fileName,
          inspection,
          error: inspection.error,
        };
      }

      // JSON backup fallback
      let jsonContent = '';
      if (Platform.OS === 'web' && webFile) {
        jsonContent = await webFile.text();
      } else if (fileAsset.uri) {
        const file = new File(fileAsset.uri);
        jsonContent = await file.text();
      }

      if (!jsonContent) {
        return { success: false, error: 'Selected backup file is empty.' };
      }

      const jsonCheck = this.validateAndParseBackupContent(jsonContent);
      if (!jsonCheck.success || !jsonCheck.data) {
        return { success: false, error: jsonCheck.error };
      }

      const snapshot: CompleteWorkspaceSnapshot = {
        user: jsonCheck.data.user,
        tasks: jsonCheck.data.tasks || [],
        taskActivity: jsonCheck.data.taskActivity || [],
        events: jsonCheck.data.events || [],
        expenses: jsonCheck.data.expenses || [],
        financialAccounts: jsonCheck.data.financialAccounts || [],
        budgets: jsonCheck.data.budgets || [],
        categoryBudgets: jsonCheck.data.categoryBudgets || [],
        subscriptions: jsonCheck.data.subscriptions || [],
        subscriptionPayments: jsonCheck.data.subscriptionPayments || [],
        savingsGoals: jsonCheck.data.savingsGoals || [],
        savingsContributions: jsonCheck.data.savingsContributions || [],
        financialPreferences: jsonCheck.data.financialPreferences || {},
        notes: jsonCheck.data.notes || [],
        notebooks: jsonCheck.data.notebooks || [],
        noteCategories: jsonCheck.data.noteCategories || [],
        noteTemplates: jsonCheck.data.noteTemplates || [],
        noteRevisions: jsonCheck.data.noteRevisions || [],
        editorPreferences: jsonCheck.data.editorPreferences || {},
        urls: jsonCheck.data.urls || [],
        notifications: jsonCheck.data.notifications || [],
        settings: jsonCheck.data.settings,
        attachments: jsonCheck.data.attachments || [],
      };

      const inspection: ValidatedBackupInspection = {
        success: true,
        isZip: false,
        snapshot,
        summary: {
          tasksCount: snapshot.tasks.length,
          eventsCount: snapshot.events.length,
          expensesCount: snapshot.expenses.length,
          budgetsCount: snapshot.budgets.length,
          subscriptionsCount: snapshot.subscriptions.length,
          goalsCount: snapshot.savingsGoals.length,
          urlsCount: snapshot.urls.length,
          notesCount: snapshot.notes.length,
          notebooksCount: snapshot.notebooks.length,
          attachmentsCount: snapshot.attachments.length,
          mediaFilesCount: 0,
          totalMediaBytes: 0,
          userName: jsonCheck.summary?.userName || 'Workspace User',
          workspaceId: snapshot.user?.id || 'AGX-LOCAL',
          exportedAt: jsonCheck.summary?.exportedAt || new Date().toISOString(),
          format: jsonCheck.summary?.format || 'AgendaX JSON Backup',
          backupMode: 'data_only',
          isPasswordEncrypted: false,
          schemaVersion: 7,
          hasSqliteBinary: false,
        },
      };

      return {
        success: true,
        isZip: false,
        uri: fileAsset.uri,
        webFile,
        fileName,
        jsonText: jsonContent,
        inspection,
      };
    } catch (e: any) {
      console.error('[BackupService] pickBackupArchive error:', e);
      return { success: false, error: e?.message || 'Failed to read backup file' };
    }
  },

  async unlockEncryptedZip(
    uri: string,
    password: string,
    webFile?: any
  ): Promise<ValidatedBackupInspection> {
    const zipBytes = await readBinarySource(uri, webFile);
    return validateAndInspectZipArchive(zipBytes, password);
  },

  /** Legacy picker preserved cleanly for older callers */
  async pickAndValidateBackup(): Promise<{
    success: boolean;
    data?: WorkspaceData;
    isZip?: boolean;
    summary?: {
      tasksCount: number;
      eventsCount: number;
      expensesCount: number;
      urlsCount: number;
      notesCount?: number;
      attachmentsCount?: number;
      userName: string;
      exportedAt: string;
      format: string;
    };
    error?: string;
  }> {
    const picked = await this.pickBackupArchive();
    if (!picked.success || !picked.inspection?.success || !picked.inspection.snapshot) {
      return { success: false, error: picked.error || picked.inspection?.error || 'Validation failed' };
    }
    const snap = picked.inspection.snapshot;
    return {
      success: true,
      data: snap as unknown as WorkspaceData,
      isZip: picked.isZip,
      summary: {
        tasksCount: snap.tasks.length,
        eventsCount: snap.events.length,
        expensesCount: snap.expenses.length,
        urlsCount: snap.urls.length,
        notesCount: snap.notes.length,
        attachmentsCount: snap.attachments.length,
        userName: picked.inspection.summary?.userName || 'Workspace User',
        exportedAt: picked.inspection.summary?.exportedAt || new Date().toISOString(),
        format: picked.inspection.summary?.format || 'AgendaX Backup',
      },
    };
  },

  validateAndParseBackupContent(jsonString: string): {
    success: boolean;
    data?: WorkspaceData;
    isZip?: boolean;
    summary?: {
      tasksCount: number;
      eventsCount: number;
      expensesCount: number;
      urlsCount: number;
      notesCount?: number;
      attachmentsCount?: number;
      userName: string;
      exportedAt: string;
      format: string;
    };
    error?: string;
  } {
    try {
      const parsed = JSON.parse(jsonString);
      let workspaceData: WorkspaceData | null = null;
      let exportedAt = '';

      if (parsed.isEncrypted && parsed.encryptedPayload) {
        workspaceData = Encryption.decryptVault(parsed.encryptedPayload);
        exportedAt = parsed.exportedAt || 'Encrypted Vault';
      } else if (parsed.app === 'AgendaX' && parsed.data) {
        workspaceData = parsed.data;
        exportedAt = parsed.exportedAt || 'Unknown date';
      } else if (parsed.user || parsed.tasks || parsed.events || parsed.notes) {
        workspaceData = parsed;
        exportedAt = 'Direct JSON format';
      }

      if (!workspaceData) {
        return { success: false, error: 'Invalid AgendaX backup format' };
      }

      const validatedData: WorkspaceData = {
        user: workspaceData.user || null,
        tasks: Array.isArray(workspaceData.tasks) ? workspaceData.tasks : [],
        taskActivity: Array.isArray(workspaceData.taskActivity) ? workspaceData.taskActivity : [],
        events: Array.isArray(workspaceData.events) ? workspaceData.events : [],
        expenses: Array.isArray(workspaceData.expenses) ? workspaceData.expenses : [],
        financialAccounts: Array.isArray(workspaceData.financialAccounts)
          ? workspaceData.financialAccounts
          : [],
        budgets: Array.isArray(workspaceData.budgets) ? workspaceData.budgets : [],
        categoryBudgets: Array.isArray(workspaceData.categoryBudgets)
          ? workspaceData.categoryBudgets
          : [],
        subscriptions: Array.isArray(workspaceData.subscriptions)
          ? workspaceData.subscriptions
          : [],
        subscriptionPayments: Array.isArray(workspaceData.subscriptionPayments)
          ? workspaceData.subscriptionPayments
          : [],
        savingsGoals: Array.isArray(workspaceData.savingsGoals)
          ? workspaceData.savingsGoals
          : [],
        savingsContributions: Array.isArray(workspaceData.savingsContributions)
          ? workspaceData.savingsContributions
          : [],
        financialPreferences: workspaceData.financialPreferences || {},
        urls: Array.isArray(workspaceData.urls) ? workspaceData.urls : [],
        notes: Array.isArray(workspaceData.notes) ? workspaceData.notes : [],
        notebooks: Array.isArray(workspaceData.notebooks) ? workspaceData.notebooks : [],
        noteCategories: Array.isArray(workspaceData.noteCategories)
          ? workspaceData.noteCategories
          : [],
        noteTemplates: Array.isArray(workspaceData.noteTemplates)
          ? workspaceData.noteTemplates
          : [],
        noteRevisions: Array.isArray(workspaceData.noteRevisions)
          ? workspaceData.noteRevisions
          : [],
        editorPreferences: workspaceData.editorPreferences || {},
        notifications: Array.isArray(workspaceData.notifications)
          ? workspaceData.notifications
          : [],
        settings: workspaceData.settings || {
          theme: 'light',
          notificationsEnabled: true,
          hapticFeedback: true,
          defaultPriority: 'medium',
          compactView: false,
          badgeCountEnabled: true,
        },
        attachments: Array.isArray(workspaceData.attachments) ? workspaceData.attachments : [],
      };

      return {
        success: true,
        data: validatedData,
        isZip: false,
        summary: {
          tasksCount: validatedData.tasks.length,
          eventsCount: validatedData.events.length,
          expensesCount: validatedData.expenses.length,
          urlsCount: validatedData.urls.length,
          notesCount: validatedData.notes?.length || 0,
          attachmentsCount: validatedData.attachments?.length || 0,
          userName: validatedData.user?.name || 'Workspace User',
          exportedAt,
          format: 'AgendaX JSON Backup',
        },
      };
    } catch {
      return { success: false, error: 'Corrupted or invalid JSON format' };
    }
  },

  getStorageStats: getWorkspaceStorageStats,
  getHistory: getBackupHistory,
};
