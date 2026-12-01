import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME, CREATE_TABLES_SQL, PRAGMA_SETUP_SQL } from './schema';

const WEB_SQLITE_SNAPSHOT_KEY = '@agendax_web_sqlite_snapshot_v1';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let isWebMemoryFallback = false;
let webSaveTimer: ReturnType<typeof setTimeout> | null = null;

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function saveWebMemorySnapshotDebounced(db: SQLite.SQLiteDatabase): void {
  if (Platform.OS !== 'web' || !isWebMemoryFallback || typeof localStorage === 'undefined') {
    return;
  }
  if (webSaveTimer) {
    clearTimeout(webSaveTimer);
  }
  webSaveTimer = setTimeout(async () => {
    try {
      const bytes = await db.serializeAsync('main');
      if (bytes && bytes.length > 0) {
        localStorage.setItem(WEB_SQLITE_SNAPSHOT_KEY, uint8ArrayToBase64(bytes));
      }
    } catch (e) {
      console.warn('[Database] Failed to persist web SQLite snapshot:', e);
    }
  }, 120);
}

function attachWebSnapshotHooks(db: SQLite.SQLiteDatabase): SQLite.SQLiteDatabase {
  if (Platform.OS !== 'web' || !isWebMemoryFallback) {
    return db;
  }
  const origRunAsync = db.runAsync.bind(db);
  const origExecAsync = db.execAsync.bind(db);

  (db as any).runAsync = async (source: string, ...params: any[]) => {
    const res = await origRunAsync(source, ...params);
    if (!/^\s*SELECT\b/i.test(source)) {
      saveWebMemorySnapshotDebounced(db);
    }
    return res;
  };

  (db as any).execAsync = async (source: string) => {
    const res = await origExecAsync(source);
    saveWebMemorySnapshotDebounced(db);
    return res;
  };

  return db;
}

async function openDatabaseWithWebFallback(): Promise<SQLite.SQLiteDatabase> {
  if (Platform.OS !== 'web') {
    isWebMemoryFallback = false;
    return await SQLite.openDatabaseAsync(DATABASE_NAME);
  }

  try {
    isWebMemoryFallback = false;
    return await SQLite.openDatabaseAsync(DATABASE_NAME);
  } catch (err) {
    console.warn(
      '[Database] Persistent OPFS SQLite unavailable (e.g. concurrent tab lock or browser restriction). Falling back to persistent memory SQLite:',
      err
    );
    isWebMemoryFallback = true;

    if (typeof localStorage !== 'undefined') {
      try {
        const saved = localStorage.getItem(WEB_SQLITE_SNAPSHOT_KEY);
        if (saved) {
          const bytes = base64ToUint8Array(saved);
          const restoredDb = await SQLite.deserializeDatabaseAsync(bytes);
          return attachWebSnapshotHooks(restoredDb);
        }
      } catch (restoreErr) {
        console.warn('[Database] Could not restore web SQLite snapshot, starting fresh memory DB:', restoreErr);
      }
    }

    const memDb = await SQLite.openDatabaseAsync(':memory:');
    return attachWebSnapshotHooks(memDb);
  }
}

export const Database = {
  async getDatabaseAsync(): Promise<SQLite.SQLiteDatabase> {
    if (dbInstance) {
      try {
        await dbInstance.getFirstAsync('SELECT 1;');
        return dbInstance;
      } catch (err) {
        console.warn('[Database] Existing connection invalid or closed, re-opening SQLite database:', err);
        dbInstance = null;
      }
    }

    return this.initDatabaseAsync();
  },

  /**
   * Initialize database connection and execute initial schema DDL.
   * Guarded by a single-flight promise lock so concurrent startup callers
   * (ThemeProvider, SecurityProvider, WorkspaceProvider, Migrations) never
   * open duplicate OPFS handles on web.
   */
  async initDatabaseAsync(): Promise<SQLite.SQLiteDatabase> {
    if (dbInstance) {
      return dbInstance;
    }

    if (initPromise) {
      return initPromise;
    }

    initPromise = (async () => {
      try {
        const db = await openDatabaseWithWebFallback();

        // Run PRAGMAs individually FIRST — they cannot be mixed with DDL in execAsync.
        // On web (wa-sqlite OPFS/memory), WAL mode is unsupported and unnecessary.
        for (const pragma of PRAGMA_SETUP_SQL) {
          if (Platform.OS === 'web' && /journal_mode/i.test(pragma)) {
            continue;
          }
          try {
            await db.runAsync(pragma);
          } catch (pragmaErr) {
            if (Platform.OS !== 'web') {
              throw pragmaErr;
            }
            console.warn('[Database] Web PRAGMA skipped:', pragma, pragmaErr);
          }
        }

        // Execute schema creation (CREATE TABLE IF NOT EXISTS only)
        await db.execAsync(CREATE_TABLES_SQL);

        // Run any pending schema migrations
        const { Migrations } = await import('./migrations');
        await Migrations.runSchemaMigrations(db);

        dbInstance = db;
        return db;
      } catch (error) {
        console.error('[Database] Failed to initialize SQLite database:', error);
        throw error;
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  },

  /**
   * Execute callback within a database transaction
   */
  async withTransactionAsync<T>(callback: (db: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
    const db = await this.getDatabaseAsync();
    let result: T;
    await db.withTransactionAsync(async () => {
      result = await callback(db);
    });
    if (Platform.OS === 'web' && isWebMemoryFallback) {
      saveWebMemorySnapshotDebounced(db);
    }
    return result!;
  },

  /**
   * Checkpoint the WAL journal into the main database file
   * Called when app enters background so no uncommitted pages remain in WAL
   */
  async checkpointAsync(): Promise<void> {
    if (Platform.OS === 'web') {
      if (dbInstance && isWebMemoryFallback) {
        saveWebMemorySnapshotDebounced(dbInstance);
      }
      return;
    }
    if (dbInstance) {
      try {
        await dbInstance.runAsync('PRAGMA wal_checkpoint(PASSIVE);');
      } catch (e) {
        console.warn('[Database] WAL checkpoint warning:', e);
      }
    }
  },

  /**
   * Close database connection (used for file replacement during restore)
   */
  async closeDatabaseAsync(): Promise<void> {
    if (dbInstance) {
      try {
        await dbInstance.closeAsync();
      } catch (e) {
        console.warn('[Database] Close error:', e);
      }
      dbInstance = null;
    }
  },

  /**
   * Get raw database name
   */
  getDatabaseName(): string {
    return DATABASE_NAME;
  },
};
