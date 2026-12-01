import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import JSZip from 'jszip';
import { FileStorage } from '../../storage/fileStorage';
import {
  ARCHIVE_LIMITS,
  decryptBytesWithPassword,
  decryptJsonWithPassword,
  EncryptedEnvelope,
  sanitizeArchiveEntryPath,
  sha256Bytes,
} from './fileIntegrity.service';
import {
  CompleteWorkspaceSnapshot,
  CURRENT_BACKUP_FORMAT_VERSION,
  PortableBackupManifest,
} from './backupManifest';

export interface ValidatedBackupInspection {
  success: boolean;
  requiresPassword?: boolean;
  isZip: boolean;
  manifest?: PortableBackupManifest;
  zip?: JSZip;
  snapshot?: CompleteWorkspaceSnapshot;
  expectedChecksums?: Map<string, string>;
  archiveBytesSize?: number;
  summary?: {
    tasksCount: number;
    eventsCount: number;
    expensesCount: number;
    budgetsCount: number;
    subscriptionsCount: number;
    goalsCount: number;
    urlsCount: number;
    notesCount: number;
    notebooksCount: number;
    attachmentsCount: number;
    mediaFilesCount: number;
    totalMediaBytes: number;
    userName: string;
    workspaceId: string;
    exportedAt: string;
    format: string;
    backupMode: 'complete' | 'data_only';
    isPasswordEncrypted: boolean;
    schemaVersion: number;
    hasSqliteBinary: boolean;
  };
  error?: string;
}

function isSqliteHeaderValid(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 16) return false;
  const sig = 'SQLite format 3\0';
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig.charCodeAt(i)) return false;
  }
  return true;
}

export async function readBinarySource(uri: string, webFile?: any): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    if (webFile && typeof webFile.arrayBuffer === 'function') {
      const buf = await webFile.arrayBuffer();
      return new Uint8Array(buf);
    }
    if (uri) {
      const res = await fetch(uri);
      const buf = await res.arrayBuffer();
      return new Uint8Array(buf);
    }
    throw new Error('Unable to read backup archive bytes on web.');
  }

  const file = new File(uri);
  if (!file.exists) {
    throw new Error('Selected backup file does not exist or cannot be accessed.');
  }
  return await file.bytes();
}

/**
 * Validates security constraints on any ZIP archive:
 * - Entry count <= MAX_ENTRIES
 * - Path traversal / absolute path / null byte checks
 * - Uncompressed size limits + available device disk space check
 */
export function validateZipSecurity(zip: JSZip): { ok: boolean; error?: string; totalBytes: number } {
  const keys = Object.keys(zip.files);
  if (keys.length === 0) {
    return { ok: false, error: 'Archive is empty.', totalBytes: 0 };
  }
  if (keys.length > ARCHIVE_LIMITS.maxEntries) {
    return {
      ok: false,
      error: `Archive exceeds safety entry limit (${ARCHIVE_LIMITS.maxEntries} entries).`,
      totalBytes: 0,
    };
  }

  let totalUncompressed = 0;
  for (const rawKey of keys) {
    const safe = sanitizeArchiveEntryPath(rawKey);
    if (!safe) {
      return {
        ok: false,
        error: `Rejected unsafe archive path: ${rawKey}`,
        totalBytes: totalUncompressed,
      };
    }

    const entry: any = zip.files[rawKey];
    const uncompressedSize = entry?._data?.uncompressedSize;
    if (typeof uncompressedSize === 'number' && uncompressedSize >= 0) {
      if (uncompressedSize > ARCHIVE_LIMITS.maxSingleFileBytes) {
        return {
          ok: false,
          error: `Archive entry exceeds 100 MB single-file limit: ${safe}`,
          totalBytes: totalUncompressed,
        };
      }
      totalUncompressed += uncompressedSize;
      if (totalUncompressed > ARCHIVE_LIMITS.maxTotalUncompressedBytes) {
        return {
          ok: false,
          error: 'Archive exceeds 500 MB uncompressed safety limit.',
          totalBytes: totalUncompressed,
        };
      }
    }
  }

  const freeBytes = FileStorage.getAvailableDiskSpaceBytes();
  if (freeBytes !== null && totalUncompressed > 0 && freeBytes < totalUncompressed * 1.15) {
    return {
      ok: false,
      error: 'Insufficient device storage space to safely stage and restore this archive.',
      totalBytes: totalUncompressed,
    };
  }

  return { ok: true, totalBytes: totalUncompressed };
}

/**
 * Inspects & validates either a modern v2 portable ZIP archive, a legacy v1 AgendaX ZIP,
 * or parses raw ZIP bytes with optional password decryption.
 */
export async function validateAndInspectZipArchive(
  zipBytes: Uint8Array,
  password?: string
): Promise<ValidatedBackupInspection> {
  try {
    const zip = await JSZip.loadAsync(zipBytes);
    const secCheck = validateZipSecurity(zip);
    if (!secCheck.ok) {
      return { success: false, isZip: true, error: secCheck.error };
    }

    const expectedChecksums = new Map<string, string>();
    const manifestEntry = zip.file('manifest.json');
    let manifest: PortableBackupManifest | undefined;

    if (manifestEntry) {
      const manifestStr = await manifestEntry.async('string');
      const parsedManifest = JSON.parse(manifestStr);
      if (parsedManifest.app && parsedManifest.app !== 'AgendaX') {
        return {
          success: false,
          isZip: true,
          error: `Unsupported backup application identifier: ${parsedManifest.app}`,
        };
      }
      if (
        typeof parsedManifest.formatVersion === 'number' &&
        parsedManifest.formatVersion > CURRENT_BACKUP_FORMAT_VERSION
      ) {
        return {
          success: false,
          isZip: true,
          error: `Backup format v${parsedManifest.formatVersion} requires a newer version of AgendaX.`,
        };
      }
      manifest = parsedManifest;
      for (const f of parsedManifest.files || []) {
        if (f?.relativePath && f?.sha256) {
          expectedChecksums.set(f.relativePath, f.sha256);
        }
      }
    }

    // Check encryption lock before attempting payload decode
    const encryptedDbJsonEntry = zip.file('database/workspace.json.enc');
    const plainDbJsonEntry =
      zip.file(manifest?.databaseJsonPath || 'database/workspace.json') ||
      zip.file('workspace.json');

    const isPasswordEncrypted = Boolean(
      manifest?.isPasswordEncrypted || encryptedDbJsonEntry
    );

    if (isPasswordEncrypted && !password) {
      return {
        success: false,
        requiresPassword: true,
        isZip: true,
        manifest,
        archiveBytesSize: zipBytes.byteLength,
        error: 'Password required to unlock this encrypted AgendaX backup.',
      };
    }

    // Verify binary SQLite snapshot if present
    const sqliteEncEntry = zip.file('database/agendax.sqlite.enc');
    const sqlitePlainEntry = zip.file(manifest?.databaseSnapshotPath || 'database/agendax.sqlite');
    let hasSqliteBinary = false;

    if (sqliteEncEntry && password) {
      const rawEncStr = await sqliteEncEntry.async('string');
      const encEnv = JSON.parse(rawEncStr) as EncryptedEnvelope;
      const sqlitePlainBytes = await decryptBytesWithPassword(encEnv, password);
      if (sqlitePlainBytes.length > 0 && !isSqliteHeaderValid(sqlitePlainBytes)) {
        return {
          success: false,
          isZip: true,
          error: 'Decrypted SQLite snapshot failed SQLite header verification.',
        };
      }
      hasSqliteBinary = isSqliteHeaderValid(sqlitePlainBytes);
    } else if (sqlitePlainEntry) {
      const sqliteBytes = await sqlitePlainEntry.async('uint8array');
      if (sqliteBytes.length > 0) {
        const expectedSqliteHash = expectedChecksums.get(
          manifest?.databaseSnapshotPath || 'database/agendax.sqlite'
        );
        if (expectedSqliteHash) {
          const actualHash = await sha256Bytes(sqliteBytes);
          if (actualHash !== expectedSqliteHash) {
            return {
              success: false,
              isZip: true,
              error: 'SQLite database snapshot checksum mismatch — archive may be corrupted.',
            };
          }
        }
        if (!isSqliteHeaderValid(sqliteBytes)) {
          return {
            success: false,
            isZip: true,
            error: 'Invalid SQLite database header inside archive.',
          };
        }
        hasSqliteBinary = true;
      }
    }

    // Decode structured workspace snapshot (supports encrypted, v2, and legacy v1 workspace.json)
    let snapshot: CompleteWorkspaceSnapshot | null = null;
    if (encryptedDbJsonEntry && password) {
      const encStr = await encryptedDbJsonEntry.async('string');
      snapshot = await decryptJsonWithPassword<CompleteWorkspaceSnapshot>(encStr, password);
    } else if (plainDbJsonEntry) {
      const jsonStr = await plainDbJsonEntry.async('string');
      const entryPath = manifest?.databaseJsonPath || 'database/workspace.json';
      const expectedJsonSha = expectedChecksums.get(entryPath);
      if (expectedJsonSha) {
        const actualSha = await sha256Bytes(new TextEncoder().encode(jsonStr));
        if (actualSha !== expectedJsonSha) {
          return {
            success: false,
            isZip: true,
            error: 'Database JSON checksum mismatch — archive may be corrupted.',
          };
        }
      }
      const parsedJson = JSON.parse(jsonStr);
      if (parsedJson.isEncrypted && parsedJson.encryptedPayload) {
        const { Encryption } = await import('../../storage/encryption');
        snapshot = Encryption.decryptVault(parsedJson.encryptedPayload);
      } else if (parsedJson.app === 'AgendaX' && parsedJson.data) {
        snapshot = parsedJson.data;
      } else {
        snapshot = parsedJson;
      }
    }

    if (!snapshot) {
      return {
        success: false,
        isZip: true,
        error: 'Invalid AgendaX ZIP: missing workspace database snapshot.',
      };
    }

    // Merge optional preferences JSON if present
    const encPrefEntry = zip.file('settings/preferences.json.enc');
    const plainPrefEntry = zip.file(manifest?.preferencesPath || 'settings/preferences.json');
    if (encPrefEntry && password) {
      try {
        const prefs = await decryptJsonWithPassword<any>(await encPrefEntry.async('string'), password);
        if (prefs.settings && !snapshot.settings) snapshot.settings = prefs.settings;
        if (prefs.financialPreferences) snapshot.financialPreferences = prefs.financialPreferences;
        if (prefs.editorPreferences) snapshot.editorPreferences = prefs.editorPreferences;
      } catch {
        // Already validated password above
      }
    } else if (plainPrefEntry) {
      try {
        const prefs = JSON.parse(await plainPrefEntry.async('string'));
        if (prefs.settings && !snapshot.settings) snapshot.settings = prefs.settings;
        if (prefs.financialPreferences) snapshot.financialPreferences = prefs.financialPreferences;
        if (prefs.editorPreferences) snapshot.editorPreferences = prefs.editorPreferences;
      } catch {
        // Ignore non-fatal preference parse error
      }
    }

    const mediaCount =
      manifest?.mediaFileCount ??
      Object.keys(zip.files).filter(
        (k) => !zip.files[k].dir && (k.startsWith('media/') || k.startsWith('documents/'))
      ).length;

    return {
      success: true,
      isZip: true,
      manifest,
      zip,
      snapshot,
      expectedChecksums,
      archiveBytesSize: zipBytes.byteLength,
      summary: {
        tasksCount: snapshot.tasks?.length || 0,
        eventsCount: snapshot.events?.length || 0,
        expensesCount: snapshot.expenses?.length || 0,
        budgetsCount: snapshot.budgets?.length || 0,
        subscriptionsCount: snapshot.subscriptions?.length || 0,
        goalsCount: snapshot.savingsGoals?.length || 0,
        urlsCount: snapshot.urls?.length || 0,
        notesCount: snapshot.notes?.length || 0,
        notebooksCount: snapshot.notebooks?.length || 0,
        attachmentsCount: snapshot.attachments?.length || 0,
        mediaFilesCount: mediaCount,
        totalMediaBytes: manifest?.totalMediaBytes || 0,
        userName: snapshot.user?.name || manifest?.workspaceUserName || 'Workspace User',
        workspaceId: snapshot.user?.id || manifest?.workspaceId || 'AGX-LOCAL',
        exportedAt: manifest?.createdAt || new Date().toISOString(),
        format: isPasswordEncrypted
          ? 'Encrypted AgendaX ZIP (v2)'
          : manifest?.formatVersion === 2
            ? 'AgendaX Portable ZIP (v2)'
            : 'AgendaX ZIP Archive (v1)',
        backupMode: manifest?.backupMode || (mediaCount > 0 ? 'complete' : 'data_only'),
        isPasswordEncrypted,
        schemaVersion: manifest?.schemaVersion || 7,
        hasSqliteBinary,
      },
    };
  } catch (e: any) {
    return {
      success: false,
      isZip: true,
      error: e?.message || 'Failed to inspect or decrypt ZIP archive.',
    };
  }
}
