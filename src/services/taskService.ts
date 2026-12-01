import { EventRepeat, Priority, SubtaskItem, TaskCategory, TaskItem, TaskStatus } from '../types';
import { generateUniqueId, getTodayDateString } from '../utils';

export type TaskFilter =
  | 'all'
  | 'today'
  | 'upcoming'
  | 'in_progress'
  | 'pending'
  | 'completed'
  | 'overdue'
  | 'archived';

export type TaskSort = 'dueDate' | 'priority' | 'createdAt' | 'title' | 'custom';
export type TaskGroupBy = 'none' | 'category' | 'project' | 'milestone' | 'priority' | 'status' | 'dueDate';

const PriorityWeight: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export const TaskService = {
  computeProgress(subtasks?: SubtaskItem[], manualProgress?: number, completed?: boolean): number {
    if (completed) return 100;
    if (subtasks && subtasks.length > 0) {
      const done = subtasks.filter((s) => s.completed).length;
      return Math.round((done / subtasks.length) * 100);
    }
    if (typeof manualProgress === 'number') {
      return Math.max(0, Math.min(100, Math.round(manualProgress)));
    }
    return 0;
  },

  getEffectiveStatus(task: TaskItem): TaskStatus {
    if (task.completed || task.status === 'completed') return 'completed';
    if (task.status === 'in_progress') return 'in_progress';
    return 'pending';
  },

  isOverdue(task: TaskItem, todayStr: string = getTodayDateString()): boolean {
    if (task.completed || task.archived) return false;
    if (!task.dueDate) return false;
    return task.dueDate < todayStr;
  },

  createTask(params: {
    title: string;
    description?: string;
    category?: TaskCategory;
    priority?: Priority;
    status?: TaskStatus;
    project?: string;
    milestone?: string;
    subtasks?: SubtaskItem[];
    tags?: string[];
    progress?: number;
    startDate?: string;
    dueDate?: string;
    dueTime?: string;
    repeat?: EventRepeat;
    pinned?: boolean;
    notes?: string;
    url?: string;
    reminderEnabled?: boolean;
    reminderTime?: string;
    notificationId?: string;
    mediaUri?: string;
  }): TaskItem {
    const now = new Date().toISOString();
    const completed = params.status === 'completed';
    const progress = this.computeProgress(params.subtasks, params.progress, completed);

    return {
      id: generateUniqueId('task'),
      title: params.title.trim(),
      description: params.description?.trim() || '',
      category: params.category || 'Work',
      priority: params.priority || 'medium',
      status: params.status || 'pending',
      project: params.project?.trim() || undefined,
      milestone: params.milestone?.trim() || undefined,
      subtasks: params.subtasks,
      tags: params.tags,
      progress,
      startDate: params.startDate || undefined,
      dueDate: params.dueDate || getTodayDateString(),
      dueTime: params.dueTime || '',
      repeat: params.repeat || 'none',
      pinned: Boolean(params.pinned),
      archived: false,
      notes: params.notes?.trim() || undefined,
      url: params.url?.trim() || '',
      reminderEnabled: !!params.reminderEnabled,
      reminderTime: params.reminderTime || 'none',
      notificationId: params.notificationId,
      mediaUri: params.mediaUri,
      completed,
      completedAt: completed ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };
  },

  filterTasks(
    tasks: TaskItem[],
    filter: TaskFilter,
    searchQuery: string = '',
    selectedCategory: string = 'All',
    selectedPriority: Priority | 'All' = 'All',
    selectedProject: string = 'All'
  ): TaskItem[] {
    const today = getTodayDateString();

    let filtered = tasks.filter((t) => (filter === 'archived' ? Boolean(t.archived) : !t.archived));

    if (filter === 'today') {
      filtered = filtered.filter((t) => t.dueDate === today);
    } else if (filter === 'upcoming') {
      filtered = filtered.filter((t) => !t.completed && t.dueDate > today);
    } else if (filter === 'in_progress') {
      filtered = filtered.filter((t) => !t.completed && t.status === 'in_progress');
    } else if (filter === 'pending') {
      filtered = filtered.filter((t) => !t.completed);
    } else if (filter === 'completed') {
      filtered = filtered.filter((t) => t.completed);
    } else if (filter === 'overdue') {
      filtered = filtered.filter((t) => this.isOverdue(t, today));
    }

    if (selectedCategory && selectedCategory !== 'All') {
      filtered = filtered.filter((t) => t.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    if (selectedPriority !== 'All') {
      filtered = filtered.filter((t) => t.priority === selectedPriority);
    }

    if (selectedProject && selectedProject !== 'All') {
      filtered = filtered.filter((t) => (t.project || 'General') === selectedProject);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description && t.description.toLowerCase().includes(q)) ||
          (t.project && t.project.toLowerCase().includes(q)) ||
          (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q)))
      );
    }

    return filtered;
  },

  sortTasks(tasks: TaskItem[], sortBy: TaskSort): TaskItem[] {
    const sorted = [...tasks];

    if (sortBy === 'custom') {
      sorted.sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (a.sortOrder ?? 999999) - (b.sortOrder ?? 999999);
      });
    } else if (sortBy === 'dueDate') {
      sorted.sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const dateA = `${a.dueDate} ${a.dueTime || '23:59'}`;
        const dateB = `${b.dueDate} ${b.dueTime || '23:59'}`;
        return dateA.localeCompare(dateB);
      });
    } else if (sortBy === 'priority') {
      sorted.sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (PriorityWeight[b.priority] || 0) - (PriorityWeight[a.priority] || 0);
      });
    } else if (sortBy === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'createdAt') {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return sorted;
  },

  getStats(tasks: TaskItem[]) {
    const active = tasks.filter((t) => !t.archived);
    const today = getTodayDateString();
    const todayTasks = active.filter((t) => t.dueDate === today);
    const todayCompleted = todayTasks.filter((t) => t.completed).length;
    const totalCompleted = active.filter((t) => t.completed).length;
    const inProgress = active.filter((t) => !t.completed && t.status === 'in_progress').length;
    const pending = active.filter((t) => !t.completed).length;
    const overdue = active.filter((t) => this.isOverdue(t, today)).length;

    const progressPercentage =
      todayTasks.length > 0
        ? Math.round((todayCompleted / todayTasks.length) * 100)
        : active.length > 0
          ? Math.round((totalCompleted / active.length) * 100)
          : 0;

    return {
      total: active.length,
      todayTotal: todayTasks.length,
      todayCompleted,
      totalCompleted,
      inProgress,
      pending,
      overdue,
      progressPercentage,
    };
  },
};
