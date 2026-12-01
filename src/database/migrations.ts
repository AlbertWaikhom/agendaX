import { SQLiteDatabase } from 'expo-sqlite';
import { CURRENT_SCHEMA_VERSION } from './schema';

export interface SchemaMigration {
  version: number;
  name: string;
  up: (db: SQLiteDatabase) => Promise<void>;
}

export const SCHEMA_MIGRATIONS: SchemaMigration[] = [
  {
    version: 1,
    name: 'initial_schema_v1',
    up: async (_db: SQLiteDatabase) => {
    },
  },
  {
    version: 2,
    name: 'add_user_avatar_uri',
    up: async (db: SQLiteDatabase) => {
      try {
        await db.execAsync('ALTER TABLE users ADD COLUMN avatar_uri TEXT;');
      } catch (e) {
        // Column may already exist
      }
    },
  },
  {
    version: 3,
    name: 'add_media_and_transaction_fields',
    up: async (db: SQLiteDatabase) => {
      try {
        await db.execAsync('ALTER TABLE tasks ADD COLUMN media_uri TEXT;');
      } catch { }
      try {
        await db.execAsync('ALTER TABLE events ADD COLUMN image_uri TEXT;');
      } catch { }
      try {
        await db.execAsync('ALTER TABLE expenses ADD COLUMN transaction_id TEXT;');
      } catch { }
      try {
        await db.execAsync('ALTER TABLE expenses ADD COLUMN receipt_uri TEXT;');
      } catch { }
      try {
        await db.execAsync('ALTER TABLE urls ADD COLUMN preview_image_uri TEXT;');
      } catch { }
    },
  },
  {
    version: 4,
    name: 'create_notes_table',
    up: async (db: SQLiteDatabase) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS notes (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'General',
          color TEXT,
          pinned INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_notes_pinned ON notes(pinned);
        CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes(updated_at);
      `);
    },
  },
  {
    version: 5,
    name: 'planora_workspace_extensions',
    up: async (db: SQLiteDatabase) => {
      const alterStatements = [
        'ALTER TABLE tasks ADD COLUMN status TEXT;',
        'ALTER TABLE tasks ADD COLUMN project TEXT;',
        'ALTER TABLE tasks ADD COLUMN milestone TEXT;',
        'ALTER TABLE tasks ADD COLUMN subtasks_json TEXT;',
        'ALTER TABLE tasks ADD COLUMN tags_json TEXT;',
        'ALTER TABLE tasks ADD COLUMN progress INTEGER;',
        'ALTER TABLE tasks ADD COLUMN start_date TEXT;',
        'ALTER TABLE tasks ADD COLUMN repeat TEXT;',
        'ALTER TABLE tasks ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE tasks ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE tasks ADD COLUMN sort_order INTEGER;',
        'ALTER TABLE tasks ADD COLUMN notes TEXT;',
        'ALTER TABLE urls ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE notes ADD COLUMN folder TEXT;',
        'ALTER TABLE notes ADD COLUMN tags_json TEXT;',
      ];
      for (const sql of alterStatements) {
        try {
          await db.execAsync(sql);
        } catch {
          // Column may already exist
        }
      }
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS task_activity (
          id TEXT PRIMARY KEY,
          task_id TEXT NOT NULL,
          action TEXT NOT NULL,
          summary TEXT NOT NULL,
          timestamp TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
        CREATE INDEX IF NOT EXISTS idx_tasks_archived ON tasks(archived);
        CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project);
        CREATE INDEX IF NOT EXISTS idx_task_activity_ts ON task_activity(timestamp);
      `);
    },
  },
  {
    version: 6,
    name: 'planora_finance_v6',
    up: async (db: SQLiteDatabase) => {
      const alterExpenses = [
        "ALTER TABLE expenses ADD COLUMN type TEXT NOT NULL DEFAULT 'expense';",
        'ALTER TABLE expenses ADD COLUMN amount_paise INTEGER;',
        "ALTER TABLE expenses ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR';",
        'ALTER TABLE expenses ADD COLUMN subcategory TEXT;',
        'ALTER TABLE expenses ADD COLUMN account_id TEXT;',
        'ALTER TABLE expenses ADD COLUMN transfer_to_account_id TEXT;',
        "ALTER TABLE expenses ADD COLUMN status TEXT NOT NULL DEFAULT 'completed';",
        'ALTER TABLE expenses ADD COLUMN is_recurring INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE expenses ADD COLUMN subscription_id TEXT;',
        'ALTER TABLE expenses ADD COLUMN provider_brand_id TEXT;',
        'ALTER TABLE expenses ADD COLUMN tags_json TEXT;',
        'ALTER TABLE expenses ADD COLUMN time TEXT;',
      ];
      for (const sql of alterExpenses) {
        try {
          await db.execAsync(sql);
        } catch {
          // Column may already exist
        }
      }

      // Backfill integer minor units (paise) safely for existing records
      try {
        await db.execAsync(
          'UPDATE expenses SET amount_paise = CAST(ROUND(amount * 100) AS INTEGER) WHERE amount_paise IS NULL;'
        );
      } catch {
        // Ignore if empty
      }

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS financial_accounts (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          kind TEXT NOT NULL,
          opening_balance_paise INTEGER NOT NULL DEFAULT 0,
          currency TEXT NOT NULL DEFAULT 'INR',
          color TEXT,
          icon TEXT,
          is_default INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS budgets (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          year INTEGER NOT NULL,
          month INTEGER NOT NULL,
          total_paise INTEGER NOT NULL,
          currency TEXT NOT NULL DEFAULT 'INR',
          rollover_enabled INTEGER NOT NULL DEFAULT 0,
          alert_thresholds_json TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          UNIQUE(year, month)
        );

        CREATE TABLE IF NOT EXISTS category_budgets (
          id TEXT PRIMARY KEY,
          budget_id TEXT NOT NULL,
          category TEXT NOT NULL,
          limit_paise INTEGER NOT NULL,
          alert_threshold INTEGER NOT NULL DEFAULT 80,
          updated_at TEXT NOT NULL,
          UNIQUE(budget_id, category)
        );

        CREATE TABLE IF NOT EXISTS subscriptions (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          brand_id TEXT,
          custom_icon_uri TEXT,
          kind TEXT NOT NULL DEFAULT 'subscription',
          category TEXT NOT NULL,
          amount_paise INTEGER NOT NULL,
          currency TEXT NOT NULL DEFAULT 'INR',
          frequency TEXT NOT NULL DEFAULT 'monthly',
          custom_interval_days INTEGER,
          start_date TEXT NOT NULL,
          next_billing_date TEXT NOT NULL,
          payment_method TEXT,
          account_id TEXT,
          auto_renew INTEGER NOT NULL DEFAULT 1,
          auto_record_mode TEXT NOT NULL DEFAULT 'remind',
          reminder_enabled INTEGER NOT NULL DEFAULT 1,
          reminder_days_before INTEGER NOT NULL DEFAULT 3,
          notification_id TEXT,
          trial_end_date TEXT,
          url TEXT,
          notes TEXT,
          status TEXT NOT NULL DEFAULT 'active',
          last_billed_date TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS subscription_payments (
          id TEXT PRIMARY KEY,
          subscription_id TEXT NOT NULL,
          occurrence_key TEXT NOT NULL UNIQUE,
          amount_paise INTEGER NOT NULL,
          paid_date TEXT NOT NULL,
          expense_id TEXT,
          status TEXT NOT NULL DEFAULT 'paid',
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS savings_goals (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          target_paise INTEGER NOT NULL,
          saved_paise INTEGER NOT NULL DEFAULT 0,
          target_date TEXT,
          icon TEXT NOT NULL DEFAULT 'piggy-bank',
          color TEXT NOT NULL DEFAULT '#27BF91',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS savings_contributions (
          id TEXT PRIMARY KEY,
          goal_id TEXT NOT NULL,
          amount_paise INTEGER NOT NULL,
          date TEXT NOT NULL,
          account_id TEXT,
          note TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS financial_preferences (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_expenses_type_date ON expenses(type, date);
        CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
        CREATE INDEX IF NOT EXISTS idx_expenses_account ON expenses(account_id);
        CREATE INDEX IF NOT EXISTS idx_expenses_sub ON expenses(subscription_id);
        CREATE INDEX IF NOT EXISTS idx_budgets_ym ON budgets(year, month);
        CREATE INDEX IF NOT EXISTS idx_cat_budgets_budget ON category_budgets(budget_id);
        CREATE INDEX IF NOT EXISTS idx_subs_status_next ON subscriptions(status, next_billing_date);
        CREATE INDEX IF NOT EXISTS idx_sub_payments_sub ON subscription_payments(subscription_id, paid_date);
        CREATE INDEX IF NOT EXISTS idx_savings_contrib_goal ON savings_contributions(goal_id, date);
      `);
    },
  },
  {
    version: 7,
    name: 'agendax_digital_notebook_v7',
    up: async (db: SQLiteDatabase) => {
      const alterNotes = [
        'ALTER TABLE notes ADD COLUMN notebook_id TEXT;',
        'ALTER TABLE notes ADD COLUMN section TEXT;',
        "ALTER TABLE notes ADD COLUMN note_type TEXT DEFAULT 'text';",
        'ALTER TABLE notes ADD COLUMN bookmarked INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE notes ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE notes ADD COLUMN page_order INTEGER DEFAULT 0;',
        'ALTER TABLE notes ADD COLUMN code_language TEXT;',
        'ALTER TABLE notes ADD COLUMN document_json TEXT;',
        'ALTER TABLE notes ADD COLUMN preview_json TEXT;',
      ];
      for (const sql of alterNotes) {
        try {
          await db.execAsync(sql);
        } catch {
          // Column may already exist
        }
      }

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS notebooks (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          cover_color TEXT NOT NULL DEFAULT '#635BDB',
          cover_design TEXT NOT NULL DEFAULT 'gradient',
          icon TEXT NOT NULL DEFAULT 'book',
          sections_json TEXT,
          archived INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS note_categories (
          id TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          color TEXT NOT NULL DEFAULT '#635BDB',
          icon TEXT NOT NULL DEFAULT 'tag'
        );

        CREATE TABLE IF NOT EXISTS note_templates (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          template_group TEXT NOT NULL DEFAULT 'Custom',
          description TEXT,
          payload_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS note_revisions (
          id TEXT PRIMARY KEY,
          note_id TEXT NOT NULL,
          title TEXT NOT NULL,
          content_preview TEXT,
          snapshot_json TEXT NOT NULL,
          saved_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS editor_preferences (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_notes_notebook ON notes(notebook_id);
        CREATE INDEX IF NOT EXISTS idx_notes_bookmarked ON notes(bookmarked);
        CREATE INDEX IF NOT EXISTS idx_notes_archived ON notes(archived);
        CREATE INDEX IF NOT EXISTS idx_notes_type ON notes(note_type);
        CREATE INDEX IF NOT EXISTS idx_note_revisions_note ON note_revisions(note_id, saved_at);
      `);
    },
  },
];

export const Migrations = {
  async runSchemaMigrations(db: SQLiteDatabase): Promise<void> {
    try {
      const userVersionResult = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
      const currentVersion = userVersionResult?.user_version || 0;

      for (const migration of SCHEMA_MIGRATIONS) {
        if (migration.version > currentVersion) {
          console.log(`[Migrations] Applying schema migration v${migration.version}: ${migration.name}`);
          await migration.up(db);
          // PRAGMA must use runAsync, NOT execAsync to avoid SQLITE_MISUSE
          await db.runAsync(`PRAGMA user_version = ${migration.version};`);
        }
      }
    } catch (e) {
      console.error('[Migrations] Schema migration error:', e);
    }
  },
};
