import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME, CREATE_TABLES_SQL, PRAGMA_SETUP_SQL } from './schema';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let isInitializing = false;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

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

    if (initPromise) {
      return initPromise;
    }

    initPromise = (async () => {
      try {
        const db = await this.initDatabaseAsync();
        dbInstance = db;
        return db;
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  },

  /**
   * Initialize database connection and execute initial schema DDL
   */
  async initDatabaseAsync(): Promise<SQLite.SQLiteDatabase> {
    try {
      isInitializing = true;
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

      // Run PRAGMAs individually FIRST — they cannot be mixed with DDL in execAsync
      for (const pragma of PRAGMA_SETUP_SQL) {
        await db.runAsync(pragma);
      }

      // Execute schema creation (CREATE TABLE IF NOT EXISTS only)
      await db.execAsync(CREATE_TABLES_SQL);

      // Run any pending schema migrations
      const { Migrations } = await import('./migrations');
      await Migrations.runSchemaMigrations(db);

      dbInstance = db;
      isInitializing = false;
      return db;
    } catch (error) {
      isInitializing = false;
      console.error('[Database] Failed to initialize SQLite database:', error);
      throw error;
    }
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
    return result!;
  },

  /**
   * Checkpoint the WAL journal into the main database file
   * Called when app enters background so no uncommitted pages remain in WAL
   */
  async checkpointAsync(): Promise<void> {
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
