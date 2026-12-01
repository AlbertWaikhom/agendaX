export type BackupMode = 'complete' | 'data_only';
export type RestoreMode = 'replace' | 'merge';

export type BackupProgressStage =
  | 'preparing_db'
  | 'collecting_records'
  | 'collecting_media'
  | 'compressing'
  | 'verifying'
  | 'completed';

export type RestoreProgressStage =
  | 'validating'
  | 'preparing_db'
  | 'restoring_records'
  | 'restoring_media'
  | 'updating_paths'
  | 'restoring_preferences'
  | 'rebuilding_notifications'
  | 'completed';

export interface BackupProgressEvent {
  stage: BackupProgressStage;
  label: string;
  progress: number; // 0..100 actual stage-based progress
  detail?: string;
}

export interface RestoreProgressEvent {
  stage: RestoreProgressStage;
  label: string;
  progress: number; // 0..100 actual stage-based progress
  detail?: string;
}

export interface ManifestFileChecksum {
  relativePath: string;
  size: number;
  sha256: string;
  deduplicatedFrom?: string;
}

export interface BackupRecordCounts {
  tasks: number;
  taskActivity: number;
  events: number;
  expenses: number;
  financialAccounts: number;
  budgets: number;
  categoryBudgets: number;
  subscriptions: number;
  subscriptionPayments: number;
  savingsGoals: number;
  savingsContributions: number;
  notes: number;
  notebooks: number;
  noteCategories: number;
  noteTemplates: number;
  noteRevisions: number;
  urls: number;
  notifications: number;
  attachments: number;
}

export interface PortableBackupManifest {
  app: 'AgendaX';
  formatVersion: number;
  backupVersion: number;
  appVersion: string;
  schemaVersion: number;
  backupMode: BackupMode;
  createdAt: string;
  workspaceId: string;
  workspaceUserName: string;
  isPasswordEncrypted: boolean;
  encryptionAlgorithm?: 'AES-256-GCM-PBKDF2' | 'AGX-STREAM-HMAC-V1' | 'none';
  databaseSnapshotPath: string;
  databaseJsonPath: string;
  preferencesPath: string;
  mediaDirectory: string;
  documentsDirectory: string;
  recordCounts: BackupRecordCounts;
  mediaFileCount: number;
  totalMediaBytes: number;
  files: ManifestFileChecksum[];
  supportedFeatures: string[];
}

export interface CompleteWorkspaceSnapshot {
  user: any | null;
  tasks: any[];
  taskActivity: any[];
  events: any[];
  expenses: any[];
  financialAccounts: any[];
  budgets: any[];
  categoryBudgets: any[];
  subscriptions: any[];
  subscriptionPayments: any[];
  savingsGoals: any[];
  savingsContributions: any[];
  financialPreferences: Record<string, any>;
  notes: any[];
  notebooks: any[];
  noteCategories: any[];
  noteTemplates: any[];
  noteRevisions: any[];
  editorPreferences: Record<string, any>;
  urls: any[];
  notifications: any[];
  settings: any;
  attachments: any[];
  inlineWebMedia?: Record<string, { mimeType: string; base64: string; sha256: string }>;
}

export interface BackupHistoryEntry {
  id: string;
  fileName: string;
  createdAt: string;
  mode: BackupMode;
  encrypted: boolean;
  totalRecords: number;
  mediaFilesCount: number;
  archiveBytes: number;
  platform: string;
}

export interface WorkspaceStorageStats {
  lastBackupAt: string | null;
  databaseBytes: number;
  mediaBytes: number;
  mediaFilesCount: number;
  totalRecords: number;
  estimatedBackupBytes: number;
  history: BackupHistoryEntry[];
}

export const CURRENT_BACKUP_FORMAT_VERSION = 2;
export const SUPPORTED_BACKUP_FEATURES = [
  'sqlite_binary_snapshot_v7',
  'full_relational_tables_v7',
  'finance_budgets_subscriptions_v6',
  'digital_notebook_stylus_strokes_v7',
  'relative_media_paths_v2',
  'sha256_file_checksums',
  'optional_password_encryption',
];
