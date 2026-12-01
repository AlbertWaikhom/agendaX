import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  WorkspaceData,
  LocalUser,
  TaskItem,
  EventItem,
  ExpenseItem,
  UrlItem,
  NoteItem,
  NotificationRecord,
  AppSettings,
  AttachmentItem,
  AttachmentParentType,
  TaskActivityRecord,
  FinancialAccount,
  MonthlyBudget,
  CategoryBudget,
  SubscriptionItem,
  SubscriptionPayment,
  SavingsGoal,
  SavingsContribution,
  TransactionStatus,
  TransactionType,
  NotebookItem,
  CustomNoteCategory,
  NoteTemplateItem,
  NoteRevision,
  StylusPreferences,
  toPaise,
  fromPaise,
} from '../types';
import { DEFAULT_STYLUS_PREFERENCES } from '../services/noteService';
import { FinanceRepository } from '../database/repositories/financeRepository';
import {
  advanceBillingDate,
  processDueRecurringPayments,
  scheduleSubscriptionNotification,
} from '../services/recurringPaymentsService';
import { defaultSettings } from '../storage/asyncStorage';
import { Database } from '../database/database';
import { UserRepository } from '../database/repositories/userRepository';
import { TaskRepository } from '../database/repositories/taskRepository';
import { EventRepository } from '../database/repositories/eventRepository';
import { ExpenseRepository } from '../database/repositories/expenseRepository';
import { UrlRepository } from '../database/repositories/urlRepository';
import { NoteRepository } from '../database/repositories/noteRepository';
import { NotificationRepository } from '../database/repositories/notificationRepository';
import { SettingsRepository } from '../database/repositories/settingsRepository';
import { AttachmentRepository } from '../database/repositories/attachmentRepository';
import { LegacyMigrationService } from '../services/legacyMigrationService';
import { RestoreService, RestoreResult } from '../services/restoreService';
import { UserService } from '../services/userService';
import { TaskService } from '../services/taskService';
import { EventService } from '../services/eventService';
import { UrlService } from '../services/urlService';
import { NoteService } from '../services/noteService';
import { NotificationService } from '../services/notificationService';
import { BackupService } from '../services/backupService';
import { MediaStorage } from '../storage/mediaStorage';
import { FileStorage } from '../storage/fileStorage';
import { PermissionService } from '../services/permissionService';
import { generateId, getTodayDateString } from '../utils';

interface WorkspaceContextValue {
  isLoading: boolean;
  user: LocalUser | null;
  tasks: TaskItem[];
  events: EventItem[];
  expenses: ExpenseItem[];
  urls: UrlItem[];
  notifications: NotificationRecord[];
  settings: AppSettings;
  unreadNotificationsCount: number;
  initializeUser: (name: string) => Promise<boolean>;
  updateUser: (name: string) => Promise<boolean>;
  updateUserAvatar: (avatarUri: string) => Promise<boolean>;
  removeUserAvatar: () => Promise<boolean>;
  triggerTestNotification: (soundId?: string, soundTitle?: string) => Promise<boolean>;
  addTask: (params: Parameters<typeof TaskService.createTask>[0]) => Promise<TaskItem>;
  updateTask: (task: TaskItem) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  toggleTask: (id: string) => Promise<boolean>;
  duplicateTask: (id: string) => Promise<TaskItem | null>;
  archiveTask: (id: string, archived?: boolean) => Promise<boolean>;
  toggleTaskPin: (id: string) => Promise<boolean>;
  bulkCompleteTasks: (ids: string[]) => Promise<void>;
  bulkDeleteTasks: (ids: string[]) => Promise<void>;
  reorderTasks: (orderedIds: string[]) => Promise<void>;
  taskActivity: TaskActivityRecord[];
  undoBanner: { label: string } | null;
  performUndo: () => Promise<void>;
  dismissUndo: () => void;
  addEvent: (params: Parameters<typeof EventService.createEvent>[0]) => Promise<EventItem>;
  updateEvent: (event: EventItem) => Promise<boolean>;
  deleteEvent: (id: string) => Promise<boolean>;
  addExpense: (params: {
    title: string;
    amount: number;
    amountPaise?: number;
    currency?: string;
    type?: TransactionType;
    category: string;
    subcategory?: string;
    date: string;
    time?: string;
    paymentMethod?: string;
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
  }) => Promise<ExpenseItem>;
  updateExpense: (expense: ExpenseItem) => Promise<boolean>;
  deleteExpense: (id: string) => Promise<boolean>;
  duplicateExpense: (id: string) => Promise<ExpenseItem | null>;
  bulkDeleteExpenses: (ids: string[]) => Promise<void>;
  bulkChangeExpenseCategory: (ids: string[], category: string) => Promise<void>;
  accounts: FinancialAccount[];
  budgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  subscriptions: SubscriptionItem[];
  subscriptionPayments: SubscriptionPayment[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  hideFinancialAmounts: boolean;
  toggleHideFinancialAmounts: () => Promise<void>;
  saveAccount: (account: FinancialAccount) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  saveMonthlyBudget: (
    budget: MonthlyBudget,
    categoryLimits: Array<{ category: string; limitPaise: number; alertThreshold?: number }>
  ) => Promise<void>;
  deleteMonthlyBudget: (budgetId: string) => Promise<void>;
  copyPreviousMonthBudget: (targetYear: number, targetMonth: number) => Promise<boolean>;
  applyBudgetToFutureMonths: (
    sourceYear: number,
    sourceMonth: number,
    monthsCount?: number
  ) => Promise<number>;
  saveSubscription: (sub: SubscriptionItem) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  recordSubscriptionPaymentNow: (sub: SubscriptionItem) => Promise<void>;
  saveSavingsGoal: (goal: SavingsGoal) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  addSavingsContribution: (contrib: SavingsContribution) => Promise<void>;
  addUrl: (params: { title: string; url: string; category?: string; note?: string; previewImageUri?: string }) => Promise<{ success: boolean; error?: string }>;
  addUrls: (items: Array<{ title: string; url: string; category?: string; note?: string }>) => Promise<{ success: boolean; count: number; error?: string }>;
  updateUrl: (id: string, params: { title: string; url: string; category?: string; note?: string; previewImageUri?: string; favorite?: boolean }) => Promise<{ success: boolean; error?: string }>;
  toggleUrlFavorite: (id: string) => Promise<boolean>;
  deleteUrl: (id: string) => Promise<boolean>;
  notes: NoteItem[];
  notebooks: NotebookItem[];
  customNoteCategories: CustomNoteCategory[];
  customNoteTemplates: NoteTemplateItem[];
  stylusPrefs: StylusPreferences;
  addNote: (params: Parameters<typeof NoteService.createNote>[0]) => Promise<NoteItem>;
  updateNote: (note: NoteItem) => Promise<boolean>;
  deleteNote: (id: string) => Promise<boolean>;
  togglePinNote: (id: string) => Promise<boolean>;
  toggleBookmarkNote: (id: string) => Promise<boolean>;
  archiveNote: (id: string, archived?: boolean) => Promise<boolean>;
  duplicateNote: (id: string) => Promise<NoteItem | null>;
  saveNotebook: (nb: NotebookItem) => Promise<void>;
  deleteNotebook: (id: string) => Promise<void>;
  saveCustomNoteCategory: (cat: CustomNoteCategory) => Promise<void>;
  saveCustomNoteTemplate: (tpl: NoteTemplateItem) => Promise<void>;
  saveNoteRevision: (note: NoteItem) => Promise<void>;
  getNoteRevisions: (noteId: string) => Promise<NoteRevision[]>;
  updateStylusPreferences: (patch: Partial<StylusPreferences>) => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  addAttachment: (params: {
    parentType: AttachmentParentType;
    parentId: string;
    sourceUri: string;
    originalFileName: string;
    mimeType: string;
    fileSize?: number;
  }) => Promise<AttachmentItem>;
  deleteAttachment: (attachment: AttachmentItem) => Promise<void>;
  updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
  exportData: () => Promise<{ success: boolean; message?: string; error?: string }>;
  exportZipData: () => Promise<{ success: boolean; message?: string; error?: string }>;
  importMergeData: (data: WorkspaceData) => Promise<RestoreResult>;
  importReplaceData: (data: WorkspaceData) => Promise<RestoreResult>;
  clearWorkspace: () => Promise<boolean>;
  reloadWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<LocalUser | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [urls, setUrls] = useState<UrlItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [taskActivity, setTaskActivity] = useState<TaskActivityRecord[]>([]);
  const [undoState, setUndoState] = useState<{ label: string; run: () => Promise<void> } | null>(null);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [subscriptionPayments, setSubscriptionPayments] = useState<SubscriptionPayment[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsContributions, setSavingsContributions] = useState<SavingsContribution[]>([]);
  const [hideFinancialAmounts, setHideFinancialAmounts] = useState<boolean>(false);
  const [notebooks, setNotebooks] = useState<NotebookItem[]>([]);
  const [customNoteCategories, setCustomNoteCategories] = useState<CustomNoteCategory[]>([]);
  const [customNoteTemplates, setCustomNoteTemplates] = useState<NoteTemplateItem[]>([]);
  const [stylusPrefs, setStylusPrefs] = useState<StylusPreferences>(DEFAULT_STYLUS_PREFERENCES);

  const recordTaskActivity = useCallback(async (taskId: string, action: string, summary: string) => {
    const rec: TaskActivityRecord = {
      id: generateId('act'),
      taskId,
      action,
      summary,
      timestamp: new Date().toISOString(),
    };
    setTaskActivity(prev => [rec, ...prev].slice(0, 40));
    TaskRepository.insertActivity(rec).catch(() => { });
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    try {
      await FileStorage.ensureDirectoriesAsync();
      await Database.getDatabaseAsync();
      await LegacyMigrationService.runAutoMigration();
      const [
        u,
        t,
        ev,
        exp,
        uList,
        nList,
        notifs,
        s,
        act,
        accList,
        bList,
        cbList,
        subList,
        subPayList,
        goalsList,
        contribList,
        hidePref,
        nbList,
        catList,
        tplList,
        savedStylus,
      ] = await Promise.all([
        UserRepository.getUser(),
        TaskRepository.getAllTasks(),
        EventRepository.getAllEvents(),
        ExpenseRepository.getAllExpenses(),
        UrlRepository.getAllUrls(),
        NoteRepository.getAllNotes(),
        NotificationRepository.getAllNotifications(),
        SettingsRepository.getSettings(),
        TaskRepository.getRecentActivity(30),
        FinanceRepository.ensureDefaultAccounts(),
        FinanceRepository.getAllBudgets(),
        FinanceRepository.getAllCategoryBudgets(),
        FinanceRepository.getAllSubscriptions(),
        FinanceRepository.getAllSubscriptionPayments(),
        FinanceRepository.getAllSavingsGoals(),
        FinanceRepository.getAllSavingsContributions(),
        FinanceRepository.getPreference<boolean>('hide_financial_amounts'),
        NoteRepository.ensureDefaultNotebooks(),
        NoteRepository.getCustomCategories(),
        NoteRepository.getCustomTemplates(),
        NoteRepository.getEditorPreference<StylusPreferences>('stylus_prefs'),
      ]);

      setUser(u);
      setTasks(t);
      setEvents(ev);
      setExpenses(exp);
      setUrls(uList);
      setNotes(nList);
      setNotifications(notifs);
      setSettings(s || defaultSettings);
      setTaskActivity(act || []);
      setAccounts(accList);
      setBudgets(bList);
      setCategoryBudgets(cbList);
      setSubscriptions(subList);
      setSubscriptionPayments(subPayList);
      setSavingsGoals(goalsList);
      setSavingsContributions(contribList);
      setHideFinancialAmounts(Boolean(hidePref));
      setNotebooks(nbList);
      setCustomNoteCategories(catList);
      setCustomNoteTemplates(tplList);
      if (savedStylus) setStylusPrefs({ ...DEFAULT_STYLUS_PREFERENCES, ...savedStylus });

      // Idempotently process due auto-recorded recurring subscriptions & bills
      if (subList.length > 0) {
        processDueRecurringPayments(subList, (s || defaultSettings).notificationsEnabled)
          .then((res) => {
            if (res.createdExpenses.length > 0) {
              setExpenses((prev) =>
                [...res.createdExpenses, ...prev].sort((a, b) => b.date.localeCompare(a.date))
              );
            }
            if (res.recordedPayments.length > 0) {
              setSubscriptionPayments((prev) => [...res.recordedPayments, ...prev]);
            }
            if (res.updatedSubscriptions.length > 0) {
              setSubscriptions((prev) =>
                prev.map((item) => {
                  const upd = res.updatedSubscriptions.find((x) => x.id === item.id);
                  return upd || item;
                })
              );
            }
          })
          .catch(() => { });
      }

      // Proactively request initial app permissions (Notifications, Media Storage)
      PermissionService.requestInitialPermissionsAsync().catch(() => { });
    } catch (e) {
      console.error('[WorkspaceContext] Failed to load SQLite workspace:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Checkpoint SQLite WAL journal to database file whenever app is sent to background
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background') {
        Database.checkpointAsync().catch(() => { });
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, []);

  const initializeUser = async (name: string): Promise<boolean> => {
    try {
      const newUser = UserService.createLocalUser(name);
      const welcomeNotif = NotificationService.createRecord({
        title: `Welcome to AgendaX, ${newUser.name}! 🚀`,
        message: `Your private local workspace (${newUser.id}) has been created with offline SQLite storage.`,
        type: 'system',
      });

      await UserRepository.setUser(newUser);
      await NotificationRepository.insertNotification(welcomeNotif);
      await SettingsRepository.setAllSettings(defaultSettings);

      setUser(newUser);
      setTasks([]);
      setEvents([]);
      setExpenses([]);
      setUrls([]);
      setNotes([]);
      setNotifications([welcomeNotif]);
      setSettings(defaultSettings);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Init user failed:', e);
      return false;
    }
  };

  const updateUser = async (name: string): Promise<boolean> => {
    if (!user) return false;
    const updatedUser: LocalUser = { ...user, name: name.trim() || user.name };
    await UserRepository.updateUser(updatedUser);
    setUser(updatedUser);
    return true;
  };

  const updateUserAvatar = async (avatarUri: string): Promise<boolean> => {
    if (!user) return false;
    const updatedUser: LocalUser = { ...user, avatarUri };
    await UserRepository.updateUser(updatedUser);
    setUser(updatedUser);
    return true;
  };

  const removeUserAvatar = async (): Promise<boolean> => {
    if (!user) return false;
    const updatedUser: LocalUser = { ...user, avatarUri: undefined };
    await UserRepository.updateUser(updatedUser);
    setUser(updatedUser);
    return true;
  };

  const triggerTestNotification = async (soundId: string = 'default', soundTitle?: string): Promise<boolean> => {
    return NotificationService.triggerTestReminder(soundId, soundTitle);
  };
  const addTask = async (params: Parameters<typeof TaskService.createTask>[0]): Promise<TaskItem> => {
    try {
      // Create task item immediately
      const newTask = TaskService.createTask(params);

      // Instant optimistic state update (0ms UI latency)
      setTasks(prev => [newTask, ...prev]);

      // Persist to SQLite
      await TaskRepository.insertTask(newTask);

      // Schedule notification reminder asynchronously in background if enabled
      if (params.reminderEnabled && settings.notificationsEnabled) {
        (async () => {
          try {
            const notificationId = await NotificationService.scheduleReminder({
              title: `Task Reminder: ${params.title}`,
              body: `Due at ${params.dueTime || 'today'} (${params.category || 'General'})`,
              date: params.dueDate || '',
              time: params.dueTime,
              reminderTime: params.reminderTime,
              type: 'task',
              referenceId: newTask.id,
              sound: settings.reminderSound || 'default',
            });
            if (notificationId) {
              const withNotif = { ...newTask, notificationId };
              await TaskRepository.updateTask(withNotif);
              setTasks(prev => prev.map(t => (t.id === newTask.id ? withNotif : t)));
            }
          } catch (notifErr) {
            console.warn('[WorkspaceContext] Background reminder scheduling warning:', notifErr);
          }
        })();
      }

      return newTask;
    } catch (e) {
      console.error('[WorkspaceContext] Add task error:', e);
      throw e;
    }
  };

  const updateTask = async (task: TaskItem): Promise<boolean> => {
    try {
      let notifId = task.notificationId;
      if (task.reminderEnabled && settings.notificationsEnabled) {
        if (notifId) {
          await NotificationService.cancelReminder(notifId);
        }
        notifId = await NotificationService.scheduleReminder({
          title: `Task Reminder: ${task.title}`,
          body: `Due at ${task.dueTime || 'today'}`,
          date: task.dueDate,
          time: task.dueTime,
          reminderTime: task.reminderTime,
          type: 'task',
          referenceId: task.id,
          sound: settings.reminderSound || 'default',
        });
      } else if (notifId) {
        await NotificationService.cancelReminder(notifId);
        notifId = undefined;
      }

      const isCompleted = task.status === 'completed' || task.completed;
      const computedStatus = isCompleted ? 'completed' : task.status === 'in_progress' ? 'in_progress' : 'pending';
      const computedProgress = TaskService.computeProgress(task.subtasks, task.progress, isCompleted);
      const finalTask: TaskItem = {
        ...task,
        completed: isCompleted,
        status: computedStatus,
        progress: computedProgress,
        completedAt: isCompleted ? task.completedAt || new Date().toISOString() : undefined,
        notificationId: notifId,
        updatedAt: new Date().toISOString(),
      };
      // Instant optimistic state update
      setTasks(prev => prev.map(t => (t.id === task.id ? finalTask : t)));
      await TaskRepository.updateTask(finalTask);
      recordTaskActivity(finalTask.id, 'updated', `Updated "${finalTask.title}"`);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Update task error:', e);
      return false;
    }
  };

  const deleteTask = async (id: string): Promise<boolean> => {
    try {
      const target = tasks.find(t => t.id === id);
      // Instant optimistic state update
      setTasks(prev => prev.filter(t => t.id !== id));
      if (target) {
        setUndoState({
          label: `Deleted "${target.title}"`,
          run: async () => {
            setTasks(prev => [target, ...prev]);
            await TaskRepository.insertTask(target);
          },
        });
        recordTaskActivity(target.id, 'deleted', `Deleted "${target.title}"`);
      }
      if (target?.notificationId) {
        await NotificationService.cancelReminder(target.notificationId);
      }
      await MediaStorage.deleteAttachmentsForParent('task', id);
      await TaskRepository.deleteTask(id);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Delete task error:', e);
      return false;
    }
  };

  const toggleTask = async (id: string): Promise<boolean> => {
    try {
      let updatedTask: TaskItem | null = null;

      // Immediate optimistic state update
      setTasks(prev => {
        const target = prev.find(t => t.id === id);
        if (!target) return prev;
        const isNowCompleted = !target.completed;
        updatedTask = {
          ...target,
          completed: isNowCompleted,
          status: isNowCompleted ? 'completed' : 'pending',
          progress: isNowCompleted ? 100 : TaskService.computeProgress(target.subtasks, 0, false),
          completedAt: isNowCompleted ? new Date().toISOString() : undefined,
          updatedAt: new Date().toISOString(),
        };
        return prev.map(t => (t.id === id ? updatedTask! : t));
      });

      if (!updatedTask) return false;

      // Persist to SQLite
      await TaskRepository.updateTask(updatedTask);
      recordTaskActivity(
        (updatedTask as TaskItem).id,
        (updatedTask as TaskItem).completed ? 'completed' : 'reopened',
        `${(updatedTask as TaskItem).completed ? 'Completed' : 'Reopened'} "${(updatedTask as TaskItem).title}"`
      );

      // If marked completed, cancel pending reminder notification
      const taskObj = updatedTask as TaskItem;
      if (taskObj.completed) {
        if (taskObj.notificationId) {
          await NotificationService.cancelReminder(taskObj.notificationId);
        }
      } else if (taskObj.reminderEnabled && settings.notificationsEnabled) {
        // If uncompleted and reminder was enabled, reschedule in background
        (async () => {
          try {
            const notifId = await NotificationService.scheduleReminder({
              title: `Task Reminder: ${taskObj.title}`,
              body: `Due at ${taskObj.dueTime || 'today'}`,
              date: taskObj.dueDate,
              time: taskObj.dueTime,
              reminderTime: taskObj.reminderTime,
              type: 'task',
              referenceId: id,
              sound: settings.reminderSound || 'default',
            });
            if (notifId) {
              const reschedTask = { ...taskObj, notificationId: notifId };
              await TaskRepository.updateTask(reschedTask);
              setTasks(prev => prev.map(t => (t.id === id ? reschedTask : t)));
            }
          } catch (e) {
            console.warn('[WorkspaceContext] Reschedule task reminder error:', e);
          }
        })();
      }

      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Toggle task error:', e);
      return false;
    }
  };

  const duplicateTask = async (id: string): Promise<TaskItem | null> => {
    const source = tasks.find(t => t.id === id);
    if (!source) return null;
    const copy = TaskService.createTask({
      ...source,
      title: `${source.title} (Copy)`,
      status: 'pending',
      reminderEnabled: false,
    });
    setTasks(prev => [copy, ...prev]);
    await TaskRepository.insertTask(copy);
    recordTaskActivity(copy.id, 'duplicated', `Duplicated "${source.title}"`);
    return copy;
  };

  const archiveTask = async (id: string, archived: boolean = true): Promise<boolean> => {
    const target = tasks.find(t => t.id === id);
    if (!target) return false;
    const updated = { ...target, archived, updatedAt: new Date().toISOString() };
    setTasks(prev => prev.map(t => (t.id === id ? updated : t)));
    await TaskRepository.updateTask(updated);
    setUndoState({
      label: archived ? `Archived "${target.title}"` : `Restored "${target.title}"`,
      run: async () => {
        const reverted = { ...updated, archived: !archived, updatedAt: new Date().toISOString() };
        setTasks(prev => prev.map(t => (t.id === id ? reverted : t)));
        await TaskRepository.updateTask(reverted);
      },
    });
    recordTaskActivity(id, archived ? 'archived' : 'restored', `${archived ? 'Archived' : 'Restored'} "${target.title}"`);
    return true;
  };

  const toggleTaskPin = async (id: string): Promise<boolean> => {
    const target = tasks.find(t => t.id === id);
    if (!target) return false;
    const updated = { ...target, pinned: !target.pinned, updatedAt: new Date().toISOString() };
    setTasks(prev => prev.map(t => (t.id === id ? updated : t)));
    await TaskRepository.updateTask(updated);
    return true;
  };

  const bulkCompleteTasks = async (ids: string[]): Promise<void> => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const now = new Date().toISOString();
    const updatedList: TaskItem[] = [];
    setTasks(prev =>
      prev.map(t => {
        if (!idSet.has(t.id)) return t;
        const u: TaskItem = {
          ...t,
          completed: true,
          status: 'completed',
          progress: 100,
          completedAt: t.completedAt || now,
          updatedAt: now,
        };
        updatedList.push(u);
        return u;
      })
    );
    await TaskRepository.bulkInsertTasks(updatedList);
    recordTaskActivity(ids[0], 'bulk_complete', `Completed ${ids.length} tasks`);
  };

  const bulkDeleteTasks = async (ids: string[]): Promise<void> => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const removed = tasks.filter(t => idSet.has(t.id));
    setTasks(prev => prev.filter(t => !idSet.has(t.id)));
    for (const id of ids) {
      await TaskRepository.deleteTask(id);
    }
    setUndoState({
      label: `Deleted ${removed.length} tasks`,
      run: async () => {
        setTasks(prev => [...removed, ...prev]);
        await TaskRepository.bulkInsertTasks(removed);
      },
    });
  };

  const reorderTasks = async (orderedIds: string[]): Promise<void> => {
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));
    const changed: TaskItem[] = [];
    setTasks(prev =>
      prev.map(t => {
        const order = orderMap.get(t.id);
        if (order === undefined) return t;
        const u = { ...t, sortOrder: order };
        changed.push(u);
        return u;
      })
    );
    await TaskRepository.bulkInsertTasks(changed);
  };

  const performUndo = async () => {
    if (!undoState) return;
    const action = undoState;
    setUndoState(null);
    await action.run();
  };

  const dismissUndo = () => setUndoState(null);

  // --- Event Handlers ---
  const addEvent = async (params: Parameters<typeof EventService.createEvent>[0]): Promise<EventItem> => {
    try {
      const newEvent = EventService.createEvent(params);

      // Instant optimistic state update
      setEvents(prev =>
        [...prev, newEvent].sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
      );

      // Persist to SQLite
      await EventRepository.insertEvent(newEvent);

      // Schedule event reminder asynchronously in background if enabled
      if (params.reminderEnabled && settings.notificationsEnabled) {
        (async () => {
          try {
            const notificationId = await NotificationService.scheduleReminder({
              title: `Event: ${params.name}`,
              body: `Starting at ${params.startTime}${params.location ? ` @ ${params.location}` : ''}`,
              date: params.date,
              time: params.startTime,
              reminderTime: params.reminderTime,
              type: 'event',
              referenceId: newEvent.id,
              sound: settings.reminderSound || 'default',
            });
            if (notificationId) {
              const withNotif = { ...newEvent, notificationId };
              await EventRepository.updateEvent(withNotif);
              setEvents(prev => prev.map(e => (e.id === newEvent.id ? withNotif : e)));
            }
          } catch (e) {
            console.warn('[WorkspaceContext] Background event reminder error:', e);
          }
        })();
      }

      return newEvent;
    } catch (e) {
      console.error('[WorkspaceContext] Add event error:', e);
      throw e;
    }
  };

  const updateEvent = async (event: EventItem): Promise<boolean> => {
    try {
      let notifId = event.notificationId;
      if (event.reminderEnabled && settings.notificationsEnabled) {
        if (notifId) {
          await NotificationService.cancelReminder(notifId);
        }
        notifId = await NotificationService.scheduleReminder({
          title: `Event: ${event.name}`,
          body: `Starting at ${event.startTime}`,
          date: event.date,
          time: event.startTime,
          reminderTime: event.reminderTime,
          type: 'event',
          referenceId: event.id,
          sound: settings.reminderSound || 'default',
        });
      } else if (notifId) {
        await NotificationService.cancelReminder(notifId);
        notifId = undefined;
      }

      const finalEvent = { ...event, notificationId: notifId, updatedAt: new Date().toISOString() };
      setEvents(prev => prev.map(e => (e.id === event.id ? finalEvent : e)));
      await EventRepository.updateEvent(finalEvent);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Update event error:', e);
      return false;
    }
  };

  const deleteEvent = async (id: string): Promise<boolean> => {
    try {
      const target = events.find(e => e.id === id);
      setEvents(prev => prev.filter(e => e.id !== id));
      if (target?.notificationId) {
        await NotificationService.cancelReminder(target.notificationId);
      }
      await MediaStorage.deleteAttachmentsForParent('event', id);
      await EventRepository.deleteEvent(id);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Delete event error:', e);
      return false;
    }
  };

  // --- Expense Handlers ---
  const addExpense = async (params: {
    title: string;
    amount: number;
    amountPaise?: number;
    currency?: string;
    type?: TransactionType;
    category: string;
    subcategory?: string;
    date: string;
    time?: string;
    paymentMethod?: string;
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
  }): Promise<ExpenseItem> => {
    try {
      const cleanDate = (params.date || getTodayDateString()).trim();
      const amountNum = Number(params.amount) || (params.amountPaise ? params.amountPaise / 100 : 0);
      const paise = params.amountPaise ?? toPaise(amountNum);
      const newExpense: ExpenseItem = {
        id: generateId('exp'),
        title: params.title.trim(),
        amount: amountNum,
        amountPaise: paise,
        currency: params.currency || 'INR',
        type: params.type || 'expense',
        category: params.category || 'Others',
        subcategory: params.subcategory?.trim() || undefined,
        date: cleanDate,
        time: params.time || undefined,
        paymentMethod: (params.paymentMethod as any) || 'Card',
        accountId: params.accountId,
        transferToAccountId: params.transferToAccountId,
        status: params.status || 'completed',
        isRecurring: Boolean(params.isRecurring),
        subscriptionId: params.subscriptionId,
        providerBrandId: params.providerBrandId,
        tags: params.tags,
        notes: params.notes?.trim() || undefined,
        transactionId: params.transactionId?.trim() || undefined,
        receiptUri: params.receiptUri,
        createdAt: new Date().toISOString(),
      };

      // Instant optimistic state update
      setExpenses(prev => [newExpense, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      await ExpenseRepository.insertExpense(newExpense);
      return newExpense;
    } catch (e) {
      console.error('[WorkspaceContext] Add expense error:', e);
      throw e;
    }
  };

  const updateExpense = async (expense: ExpenseItem): Promise<boolean> => {
    try {
      const updatedExpense: ExpenseItem = {
        ...expense,
        amountPaise: expense.amountPaise ?? toPaise(expense.amount),
        updatedAt: new Date().toISOString(),
      };
      // Instant optimistic state update
      setExpenses(prev =>
        prev.map(e => (e.id === expense.id ? updatedExpense : e)).sort((a, b) => b.date.localeCompare(a.date))
      );
      await ExpenseRepository.updateExpense(updatedExpense);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Update expense error:', e);
      return false;
    }
  };

  const duplicateExpense = async (id: string): Promise<ExpenseItem | null> => {
    const src = expenses.find((e) => e.id === id);
    if (!src) return null;
    return addExpense({
      title: `${src.title} (Copy)`,
      amount: src.amount,
      amountPaise: src.amountPaise,
      currency: src.currency,
      type: src.type,
      category: src.category,
      subcategory: src.subcategory,
      date: getTodayDateString(),
      paymentMethod: src.paymentMethod,
      accountId: src.accountId,
      transferToAccountId: src.transferToAccountId,
      status: src.status,
      tags: src.tags,
      notes: src.notes,
      providerBrandId: src.providerBrandId,
    });
  };

  const bulkDeleteExpenses = async (ids: string[]) => {
    if (ids.length === 0) return;
    const setIds = new Set(ids);
    setExpenses((prev) => prev.filter((e) => !setIds.has(e.id)));
    await ExpenseRepository.bulkDeleteExpenses(ids);
  };

  const bulkChangeExpenseCategory = async (ids: string[], category: string) => {
    if (ids.length === 0) return;
    const setIds = new Set(ids);
    const now = new Date().toISOString();
    setExpenses((prev) =>
      prev.map((e) => (setIds.has(e.id) ? { ...e, category, updatedAt: now } : e))
    );
    await ExpenseRepository.bulkUpdateCategory(ids, category);
  };

  // --- Advanced Finance Actions (Accounts, Budgets, Subscriptions, Goals) ---
  const toggleHideFinancialAmounts = async () => {
    const next = !hideFinancialAmounts;
    setHideFinancialAmounts(next);
    await FinanceRepository.setPreference('hide_financial_amounts', next);
  };

  const saveAccount = async (account: FinancialAccount) => {
    setAccounts((prev) => {
      const exists = prev.some((a) => a.id === account.id);
      return exists ? prev.map((a) => (a.id === account.id ? account : a)) : [...prev, account];
    });
    await FinanceRepository.upsertAccount(account);
  };

  const deleteAccount = async (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    await FinanceRepository.deleteAccount(id);
  };

  const saveMonthlyBudget = async (
    budget: MonthlyBudget,
    categoryLimits: Array<{ category: string; limitPaise: number; alertThreshold?: number }>
  ) => {
    await FinanceRepository.saveMonthlyBudgetWithCategories(budget, categoryLimits);
    const [bList, cbList] = await Promise.all([
      FinanceRepository.getAllBudgets(),
      FinanceRepository.getAllCategoryBudgets(),
    ]);
    setBudgets(bList);
    setCategoryBudgets(cbList);
  };

  const deleteMonthlyBudget = async (budgetId: string) => {
    await FinanceRepository.deleteBudget(budgetId);
    setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
    setCategoryBudgets((prev) => prev.filter((cb) => cb.budgetId !== budgetId));
  };

  const copyPreviousMonthBudget = async (targetYear: number, targetMonth: number): Promise<boolean> => {
    const prevDate = new Date(targetYear, targetMonth - 2, 1);
    const prevBudget = budgets.find(
      (b) => b.year === prevDate.getFullYear() && b.month === prevDate.getMonth() + 1
    );
    if (!prevBudget) return false;
    const prevCats = categoryBudgets.filter((cb) => cb.budgetId === prevBudget.id);
    const monthLabel = new Date(targetYear, targetMonth - 1, 1).toLocaleString('default', {
      month: 'short',
      year: 'numeric',
    });
    const now = new Date().toISOString();
    await saveMonthlyBudget(
      {
        ...prevBudget,
        id: generateId('bud'),
        name: `${monthLabel} Budget`,
        year: targetYear,
        month: targetMonth,
        createdAt: now,
        updatedAt: now,
      },
      prevCats.map((c) => ({
        category: c.category,
        limitPaise: c.limitPaise,
        alertThreshold: c.alertThreshold,
      }))
    );
    return true;
  };

  const applyBudgetToFutureMonths = async (
    sourceYear: number,
    sourceMonth: number,
    monthsCount = 6
  ): Promise<number> => {
    const sourceBudget = budgets.find((b) => b.year === sourceYear && b.month === sourceMonth);
    if (!sourceBudget) return 0;
    const sourceCats = categoryBudgets.filter((cb) => cb.budgetId === sourceBudget.id);
    const now = new Date().toISOString();
    let count = 0;

    for (let i = 1; i <= monthsCount; i++) {
      const targetDate = new Date(sourceYear, sourceMonth - 1 + i, 1);
      const y = targetDate.getFullYear();
      const m = targetDate.getMonth() + 1;
      const monthLabel = targetDate.toLocaleString('default', { month: 'short', year: 'numeric' });
      await FinanceRepository.saveMonthlyBudgetWithCategories(
        {
          ...sourceBudget,
          id: generateId('bud'),
          name: `${monthLabel} Budget`,
          year: y,
          month: m,
          createdAt: now,
          updatedAt: now,
        },
        sourceCats.map((c) => ({
          category: c.category,
          limitPaise: c.limitPaise,
          alertThreshold: c.alertThreshold,
        }))
      );
      count += 1;
    }

    const [bList, cbList] = await Promise.all([
      FinanceRepository.getAllBudgets(),
      FinanceRepository.getAllCategoryBudgets(),
    ]);
    setBudgets(bList);
    setCategoryBudgets(cbList);
    return count;
  };

  const saveSubscription = async (sub: SubscriptionItem) => {
    const notifId = await scheduleSubscriptionNotification(sub);
    const finalSub: SubscriptionItem = {
      ...sub,
      notificationId: notifId || sub.notificationId,
      updatedAt: new Date().toISOString(),
    };
    setSubscriptions((prev) => {
      const exists = prev.some((s) => s.id === finalSub.id);
      return exists
        ? prev.map((s) => (s.id === finalSub.id ? finalSub : s))
        : [...prev, finalSub].sort((a, b) => a.nextBillingDate.localeCompare(b.nextBillingDate));
    });
    await FinanceRepository.upsertSubscription(finalSub);
  };

  const deleteSubscription = async (id: string) => {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
    await FinanceRepository.deleteSubscription(id);
  };

  const recordSubscriptionPaymentNow = async (sub: SubscriptionItem) => {
    const todayStr = getTodayDateString();
    const occurrenceKey = `${sub.id}_${sub.nextBillingDate || todayStr}`;
    const now = new Date().toISOString();
    const exp = await addExpense({
      title: sub.name,
      amount: fromPaise(sub.amountPaise),
      amountPaise: sub.amountPaise,
      currency: sub.currency,
      type: 'expense',
      category: sub.category || 'Subscriptions',
      subcategory: sub.kind === 'bill' ? 'Recurring Bill' : 'Subscription',
      date: todayStr,
      paymentMethod: sub.paymentMethod || 'UPI',
      accountId: sub.accountId,
      status: 'completed',
      isRecurring: true,
      subscriptionId: sub.id,
      providerBrandId: sub.brandId,
      tags: [sub.kind === 'bill' ? 'Bill' : 'Subscription'],
      notes: `Paid ${sub.name} (${sub.frequency})`,
    });

    const pay: SubscriptionPayment = {
      id: generateId('subpay'),
      subscriptionId: sub.id,
      occurrenceKey,
      amountPaise: sub.amountPaise,
      paidDate: todayStr,
      expenseId: exp.id,
      status: 'paid',
      createdAt: now,
    };
    await FinanceRepository.insertSubscriptionPayment(pay);
    setSubscriptionPayments((prev) => [pay, ...prev]);

    const nextDate = advanceBillingDate(
      sub.nextBillingDate || todayStr,
      sub.frequency,
      sub.customIntervalDays,
      Number(sub.startDate.slice(8, 10)) || undefined
    );
    await saveSubscription({
      ...sub,
      nextBillingDate: nextDate,
      lastBilledDate: todayStr,
    });
  };

  const saveSavingsGoal = async (goal: SavingsGoal) => {
    setSavingsGoals((prev) => {
      const exists = prev.some((g) => g.id === goal.id);
      return exists ? prev.map((g) => (g.id === goal.id ? goal : g)) : [goal, ...prev];
    });
    await FinanceRepository.upsertSavingsGoal(goal);
  };

  const deleteSavingsGoal = async (id: string) => {
    setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
    setSavingsContributions((prev) => prev.filter((c) => c.goalId !== id));
    await FinanceRepository.deleteSavingsGoal(id);
  };

  const addSavingsContribution = async (contrib: SavingsContribution) => {
    await FinanceRepository.addSavingsContribution(contrib);
    setSavingsContributions((prev) => [contrib, ...prev]);
    setSavingsGoals((prev) =>
      prev.map((g) =>
        g.id === contrib.goalId
          ? { ...g, savedPaise: g.savedPaise + contrib.amountPaise, updatedAt: new Date().toISOString() }
          : g
      )
    );
  };

  const deleteExpense = async (id: string): Promise<boolean> => {
    try {
      // Instant optimistic state update
      setExpenses(prev => prev.filter(e => e.id !== id));
      await MediaStorage.deleteAttachmentsForParent('expense', id);
      await ExpenseRepository.deleteExpense(id);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Delete expense error:', e);
      return false;
    }
  };

  // --- Note Handlers ---
  const addNote = async (params: Parameters<typeof NoteService.createNote>[0]): Promise<NoteItem> => {
    try {
      const newNote = NoteService.createNote(params);
      // Instant optimistic state update
      setNotes(prev => NoteService.sortNotes([newNote, ...prev]));
      await NoteRepository.insertNote(newNote);
      return newNote;
    } catch (e) {
      console.error('[WorkspaceContext] Add note error:', e);
      throw e;
    }
  };

  const updateNote = async (note: NoteItem): Promise<boolean> => {
    try {
      const updated = { ...note, updatedAt: new Date().toISOString() };
      // Instant optimistic state update
      setNotes(prev => NoteService.sortNotes(prev.map(n => (n.id === note.id ? updated : n))));
      await NoteRepository.updateNote(updated);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Update note error:', e);
      return false;
    }
  };

  const deleteNote = async (id: string): Promise<boolean> => {
    try {
      // Instant optimistic state update
      setNotes(prev => prev.filter(n => n.id !== id));
      await NoteRepository.deleteNote(id);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Delete note error:', e);
      return false;
    }
  };

  const togglePinNote = async (id: string): Promise<boolean> => {
    try {
      let updatedPinned = false;
      setNotes(prev => {
        const target = prev.find(n => n.id === id);
        if (!target) return prev;
        updatedPinned = !target.pinned;
        const updated = { ...target, pinned: updatedPinned, updatedAt: new Date().toISOString() };
        return NoteService.sortNotes(prev.map(n => (n.id === id ? updated : n)));
      });
      await NoteRepository.togglePinNote(id, updatedPinned);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Toggle pin note error:', e);
      return false;
    }
  };

  const toggleBookmarkNote = async (id: string): Promise<boolean> => {
    const target = notes.find((n) => n.id === id);
    if (!target) return false;
    const nextVal = !target.bookmarked;
    const updated = { ...target, bookmarked: nextVal, updatedAt: new Date().toISOString() };
    setNotes((prev) => NoteService.sortNotes(prev.map((n) => (n.id === id ? updated : n))));
    await NoteRepository.toggleBookmarkNote(id, nextVal);
    return true;
  };

  const archiveNote = async (id: string, archived = true): Promise<boolean> => {
    const target = notes.find((n) => n.id === id);
    if (!target) return false;
    const updated = { ...target, archived, updatedAt: new Date().toISOString() };
    setNotes((prev) => NoteService.sortNotes(prev.map((n) => (n.id === id ? updated : n))));
    await NoteRepository.updateNote(updated);
    return true;
  };

  const duplicateNote = async (id: string): Promise<NoteItem | null> => {
    const target = notes.find((n) => n.id === id);
    if (!target) return null;
    return addNote({
      title: `${target.title} (Copy)`,
      content: target.content,
      category: target.category,
      color: target.color,
      pinned: false,
      bookmarked: false,
      notebookId: target.notebookId,
      section: target.section,
      noteType: target.noteType,
      tags: target.tags,
      pages: target.pages,
      checklists: target.checklists,
      tables: target.tables,
      codeLanguage: target.codeLanguage,
    });
  };

  const saveNotebook = async (nb: NotebookItem) => {
    setNotebooks((prev) => {
      const exists = prev.some((x) => x.id === nb.id);
      return exists ? prev.map((x) => (x.id === nb.id ? nb : x)) : [nb, ...prev];
    });
    await NoteRepository.upsertNotebook(nb);
  };

  const deleteNotebook = async (id: string) => {
    setNotebooks((prev) => prev.filter((x) => x.id !== id));
    setNotes((prev) => prev.map((n) => (n.notebookId === id ? { ...n, notebookId: undefined } : n)));
    await NoteRepository.deleteNotebook(id);
  };

  const saveCustomNoteCategory = async (cat: CustomNoteCategory) => {
    setCustomNoteCategories((prev) => {
      const exists = prev.some((c) => c.id === cat.id);
      return exists ? prev.map((c) => (c.id === cat.id ? cat : c)) : [...prev, cat];
    });
    await NoteRepository.upsertCustomCategory(cat);
  };

  const saveCustomNoteTemplate = async (tpl: NoteTemplateItem) => {
    setCustomNoteTemplates((prev) => [tpl, ...prev.filter((t) => t.id !== tpl.id)]);
    await NoteRepository.saveCustomTemplate(tpl);
  };

  const saveNoteRevision = async (note: NoteItem) => {
    const rev: NoteRevision = {
      id: generateId('rev'),
      title: note.title,
      contentPreview: note.content.slice(0, 140),
      snapshotJson: JSON.stringify({
        title: note.title,
        content: note.content,
        pages: note.pages,
        checklists: note.checklists,
        tables: note.tables,
      }),
      savedAt: new Date().toISOString(),
    };
    await NoteRepository.insertRevision(note.id, rev);
  };

  const getNoteRevisions = async (noteId: string) => {
    return NoteRepository.getRevisionsForNote(noteId);
  };

  const updateStylusPreferences = async (patch: Partial<StylusPreferences>) => {
    const next = { ...stylusPrefs, ...patch };
    setStylusPrefs(next);
    await NoteRepository.setEditorPreference('stylus_prefs', next);
  };

  // --- URL Handlers ---
  const addUrl = async (params: { title: string; url: string; category?: string; note?: string; previewImageUri?: string }) => {
    const result = UrlService.createUrl(params as any);
    if (!result.success || !result.item) {
      return { success: false, error: result.error };
    }
    // Instant optimistic state update
    setUrls(prev => [result.item!, ...prev]);
    await UrlRepository.insertUrl(result.item);
    return { success: true };
  };

  const addUrls = async (items: Array<{ title: string; url: string; category?: string; note?: string }>) => {
    try {
      const validItems: UrlItem[] = [];
      for (const item of items) {
        const res = UrlService.createUrl(item as any);
        if (res.success && res.item) {
          validItems.push(res.item);
        }
      }
      if (validItems.length === 0) {
        return { success: false, count: 0, error: 'No valid URLs provided' };
      }
      // Instant optimistic state update
      setUrls(prev => [...validItems, ...prev]);
      await UrlRepository.bulkInsertUrls(validItems);
      return { success: true, count: validItems.length };
    } catch (e: any) {
      console.error('[WorkspaceContext] Bulk add URLs error:', e);
      return { success: false, count: 0, error: e?.message || 'Failed to save URLs' };
    }
  };

  const updateUrl = async (id: string, params: { title: string; url: string; category?: string; note?: string; previewImageUri?: string }) => {
    const existing = urls.find(u => u.id === id);
    if (!existing) return { success: false, error: 'URL not found' };

    const result = UrlService.updateUrl(existing, params as any);
    if (!result.success || !result.item) {
      return { success: false, error: result.error };
    }

    // Instant optimistic state update
    setUrls(prev => prev.map(u => (u.id === id ? result.item! : u)));
    await UrlRepository.updateUrl(result.item);
    return { success: true };
  };

  const toggleUrlFavorite = async (id: string): Promise<boolean> => {
    const target = urls.find(u => u.id === id);
    if (!target) return false;
    const updated: UrlItem = { ...target, favorite: !target.favorite, updatedAt: new Date().toISOString() };
    setUrls(prev => prev.map(u => (u.id === id ? updated : u)));
    await UrlRepository.updateUrl(updated);
    return true;
  };

  const deleteUrl = async (id: string): Promise<boolean> => {
    // Instant optimistic state update
    setUrls(prev => prev.filter(u => u.id !== id));
    await MediaStorage.deleteAttachmentsForParent('url', id);
    await UrlRepository.deleteUrl(id);
    return true;
  };

  // --- Notification Handlers ---
  const markNotificationAsRead = async (id: string) => {
    await NotificationRepository.markAsRead(id);
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = async () => {
    await NotificationRepository.markAllAsRead();
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = async (id: string) => {
    await NotificationRepository.deleteNotification(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAllNotifications = async () => {
    await NotificationRepository.clearAllNotifications();
    setNotifications([]);
  };

  // --- Attachments ---
  const addAttachment = async (params: {
    parentType: AttachmentParentType;
    parentId: string;
    sourceUri: string;
    originalFileName: string;
    mimeType: string;
    fileSize?: number;
  }): Promise<AttachmentItem> => {
    return MediaStorage.saveAttachment(params);
  };

  const deleteAttachment = async (attachment: AttachmentItem): Promise<void> => {
    await MediaStorage.deleteAttachment(attachment);
  };

  // --- Settings & Storage ---
  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    const updated: AppSettings = { ...settings, ...newSettings };
    await SettingsRepository.updateSettings(newSettings);
    setSettings(updated);
  };

  const exportData = async () => {
    try {
      const [allAttachments, freshSettings] = await Promise.all([
        AttachmentRepository.getAllAttachments().catch(() => []),
        SettingsRepository.getSettings().catch(() => settings),
      ]);
      const currentWorkspace: WorkspaceData = {
        user,
        tasks,
        events,
        expenses,
        urls,
        notes,
        notifications,
        settings: freshSettings || settings,
        attachments: allAttachments,
      };
      return await BackupService.exportBackup(currentWorkspace);
    } catch (err: any) {
      console.error('[WorkspaceContext] exportData error:', err);
      return { success: false, error: err?.message || 'Failed to export backup' };
    }
  };

  const exportZipData = async () => {
    try {
      const [allAttachments, freshSettings] = await Promise.all([
        AttachmentRepository.getAllAttachments().catch(() => []),
        SettingsRepository.getSettings().catch(() => settings),
      ]);
      const currentWorkspace: WorkspaceData = {
        user,
        tasks,
        events,
        expenses,
        urls,
        notes,
        notifications,
        settings: freshSettings || settings,
        attachments: allAttachments,
      };
      return await BackupService.exportZipBackup(currentWorkspace);
    } catch (err: any) {
      console.error('[WorkspaceContext] exportZipData error:', err);
      return { success: false, error: err?.message || 'Failed to export ZIP backup' };
    }
  };

  const importMergeData = async (data: WorkspaceData): Promise<RestoreResult> => {
    const result = await RestoreService.mergeWorkspaceData(data);
    if (result.success) {
      await loadAll();
    }
    return result;
  };

  const importReplaceData = async (data: WorkspaceData): Promise<RestoreResult> => {
    const result = await RestoreService.replaceWorkspaceData(data);
    if (result.success) {
      await loadAll();
    }
    return result;
  };

  const clearWorkspace = async (): Promise<boolean> => {
    try {
      await UserRepository.setUser(null);
      await TaskRepository.clearAllTasks();
      await EventRepository.clearAllEvents();
      await ExpenseRepository.clearAllExpenses();
      await UrlRepository.clearAllUrls();
      await NoteRepository.clearAllNotes();
      await NotificationRepository.clearAllNotifications();
      await AttachmentRepository.clearAllAttachments();
      await SettingsRepository.setAllSettings(defaultSettings);

      setUser(null);
      setTasks([]);
      setEvents([]);
      setExpenses([]);
      setUrls([]);
      setNotes([]);
      setNotifications([]);
      setSettings(defaultSettings);
      return true;
    } catch (e) {
      console.error('[WorkspaceContext] Clear workspace failed:', e);
      return false;
    }
  };

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  return (
    <WorkspaceContext.Provider
      value={{
        isLoading,
        user,
        tasks,
        events,
        expenses,
        urls,
        notes,
        notifications,
        settings,
        unreadNotificationsCount,
        initializeUser,
        updateUser,
        updateUserAvatar,
        removeUserAvatar,
        triggerTestNotification,
        addTask,
        updateTask,
        deleteTask,
        toggleTask,
        duplicateTask,
        archiveTask,
        toggleTaskPin,
        bulkCompleteTasks,
        bulkDeleteTasks,
        reorderTasks,
        taskActivity,
        undoBanner: undoState ? { label: undoState.label } : null,
        performUndo,
        dismissUndo,
        addEvent,
        updateEvent,
        deleteEvent,
        addExpense,
        updateExpense,
        deleteExpense,
        duplicateExpense,
        bulkDeleteExpenses,
        bulkChangeExpenseCategory,
        accounts,
        budgets,
        categoryBudgets,
        subscriptions,
        subscriptionPayments,
        savingsGoals,
        savingsContributions,
        hideFinancialAmounts,
        toggleHideFinancialAmounts,
        saveAccount,
        deleteAccount,
        saveMonthlyBudget,
        deleteMonthlyBudget,
        copyPreviousMonthBudget,
        applyBudgetToFutureMonths,
        saveSubscription,
        deleteSubscription,
        recordSubscriptionPaymentNow,
        saveSavingsGoal,
        deleteSavingsGoal,
        addSavingsContribution,
        addUrl,
        addUrls,
        updateUrl,
        toggleUrlFavorite,
        deleteUrl,
        addNote,
        updateNote,
        deleteNote,
        togglePinNote,
        toggleBookmarkNote,
        archiveNote,
        duplicateNote,
        notebooks,
        customNoteCategories,
        customNoteTemplates,
        stylusPrefs,
        saveNotebook,
        deleteNotebook,
        saveCustomNoteCategory,
        saveCustomNoteTemplate,
        saveNoteRevision,
        getNoteRevisions,
        updateStylusPreferences,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        deleteNotification,
        clearAllNotifications,
        addAttachment,
        deleteAttachment,
        updateSettings,
        exportData,
        exportZipData,
        importMergeData,
        importReplaceData,
        clearWorkspace,
        reloadWorkspace: loadAll,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
