import {
  TransactionStatus,
  TransactionType,
} from './finance';
import {
  NoteAttachmentRef,
  NoteChecklistItem,
  NotePage,
  NoteRevision,
  NoteTableData,
  NoteType,
} from './note';

export * from './finance';
export * from './note';

export type Priority = 'high' | 'medium' | 'low';

export type TaskCategory = 'Work' | 'Personal' | 'Project' | 'Health' | 'Finance' | string;

export type UrlCategory = 'Work' | 'Tools' | 'Personal' | 'Development' | 'Documentation' | 'Design' | string;

export type EventRepeat = 'none' | 'daily' | 'weekly' | 'monthly';

export type ExpenseCategory =
  | 'Housing'
  | 'Food & Dining'
  | 'Transportation'
  | 'Utilities'
  | 'Entertainment'
  | 'Shopping'
  | 'Health'
  | 'Work'
  | 'Personal'
  | 'Other'
  | string;

export type PaymentMethod = 'Card' | 'Cash' | 'Bank Transfer' | 'UPI' | 'Digital Wallet' | 'Other';

export type ThemeMode = 'light' | 'dark' | 'system' | 'cyber' | 'sunset';

export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export type TaskViewMode = 'list' | 'kanban' | 'calendar';

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskActivityRecord {
  id: string;
  taskId: string;
  action: string;
  summary: string;
  timestamp: string;
}

export type AttachmentParentType = 'task' | 'event' | 'expense' | 'url' | 'note';

export interface AttachmentItem {
  id: string;
  parentType: AttachmentParentType;
  parentId: string;
  fileName: string;
  storedFileName: string;
  relativePath: string;
  mimeType: string;
  fileSize: number;
  isEncrypted: boolean;
  createdAt: string;
}

export interface LocalUser {
  id: string;
  name: string;
  avatarColor: string;
  avatarUri?: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  priority: Priority;
  status?: TaskStatus;
  project?: string;
  milestone?: string;
  subtasks?: SubtaskItem[];
  tags?: string[];
  progress?: number;
  startDate?: string;
  dueDate: string;
  dueTime?: string;
  repeat?: EventRepeat;
  pinned?: boolean;
  archived?: boolean;
  sortOrder?: number;
  notes?: string;
  url?: string;
  reminderEnabled: boolean;
  reminderTime?: string;
  notificationId?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  mediaUri?: string;
  attachments?: AttachmentItem[];
}

export interface EventItem {
  id: string;
  name: string;
  description?: string;
  date: string;
  startTime: string;
  endTime?: string;
  location?: string;
  url?: string;
  reminderEnabled: boolean;
  reminderTime?: string;
  repeat: EventRepeat;
  color: string;
  notificationId?: string;
  imageUri?: string;
  createdAt: string;
  updatedAt?: string;
  attachments?: AttachmentItem[];
}

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  amountPaise?: number;
  currency?: string;
  type?: TransactionType;
  category: ExpenseCategory;
  subcategory?: string;
  date: string;
  time?: string;
  paymentMethod?: PaymentMethod | string;
  accountId?: string;
  transferToAccountId?: string;
  status?: TransactionStatus;
  isRecurring?: boolean;
  subscriptionId?: string;
  providerBrandId?: string;
  tags?: string[];
  notes?: string;
  transactionId?: string;
  receiptUri?: string;
  createdAt: string;
  updatedAt?: string;
  attachments?: AttachmentItem[];
}

export interface UrlItem {
  id: string;
  title: string;
  url: string;
  category: UrlCategory;
  note?: string;
  favorite?: boolean;
  previewImageUri?: string;
  createdAt: string;
  updatedAt?: string;
  attachments?: AttachmentItem[];
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  folder?: string;
  notebookId?: string;
  section?: string;
  noteType?: NoteType;
  tags?: string[];
  color?: string;
  pinned: boolean;
  bookmarked?: boolean;
  archived?: boolean;
  pageOrder?: number;
  pages?: NotePage[];
  activePageId?: string;
  checklists?: NoteChecklistItem[];
  tables?: NoteTableData[];
  codeLanguage?: string;
  attachments?: NoteAttachmentRef[];
  revisions?: NoteRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: 'task' | 'event' | 'system';
  referenceId?: string;
  read: boolean;
  timestamp: string;
}

export type LockMode = 'biometric_system' | 'custom_pin' | 'both';

export interface SecuritySettings {
  appLockEnabled: boolean;
  lockMode: LockMode;
  customPin: string | null;
  lockedPages: string[];
  biometricsEnabled: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  notificationsEnabled: boolean;
  hapticFeedback: boolean;
  defaultPriority: Priority;
  compactView: boolean;
  badgeCountEnabled: boolean;
  currencySymbol?: string;
  monthlyBudget?: number;
  sidebarCollapsed?: boolean;
  preferredTaskView?: TaskViewMode;
  reminderSound?: string;
  security?: SecuritySettings;
  hasCompletedTour?: boolean;
}

export interface WorkspaceData {
  user: LocalUser | null;
  tasks: TaskItem[];
  taskActivity?: TaskActivityRecord[];
  events: EventItem[];
  expenses: ExpenseItem[];
  financialAccounts?: any[];
  budgets?: any[];
  categoryBudgets?: any[];
  subscriptions?: any[];
  subscriptionPayments?: any[];
  savingsGoals?: any[];
  savingsContributions?: any[];
  financialPreferences?: Record<string, any>;
  urls: UrlItem[];
  notes?: NoteItem[];
  notebooks?: any[];
  noteCategories?: any[];
  noteTemplates?: any[];
  noteRevisions?: any[];
  editorPreferences?: Record<string, any>;
  notifications: NotificationRecord[];
  settings: AppSettings;
  attachments?: AttachmentItem[];
  inlineWebMedia?: Record<string, { mimeType: string; base64: string; sha256: string }>;
}

export interface BackupPayload {
  version: string;
  app: 'AgendaX';
  exportedAt: string;
  workspaceId: string;
  data: WorkspaceData;
}

export interface ZipBackupManifest {
  app: 'AgendaX';
  backupVersion: number;
  createdAt: string;
  database: string;
  mediaDirectory: string;
  recordCounts: {
    tasks: number;
    events: number;
    expenses: number;
    urls: number;
    notes?: number;
    attachments: number;
  };
}

export interface MigrationRecord {
  id: number;
  migrationName: string;
  migrationVersion: number;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
}
