import { Database } from '../database';
import { SubtaskItem, TaskActivityRecord, TaskItem, TaskStatus } from '../../types';

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const TaskRepository = {
  async getAllTasks(): Promise<TaskItem[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, title, description, category, priority, status, project, milestone,
              subtasks_json, tags_json, progress, start_date, due_date, due_time, repeat,
              pinned, archived, sort_order, notes, url,
              reminder_enabled, reminder_time, notification_id, completed, completed_at,
              media_uri, created_at, updated_at
       FROM tasks ORDER BY COALESCE(sort_order, 999999) ASC, created_at DESC;`
    );

    return rows.map((r) => {
      const completed = Boolean(r.completed);
      const status: TaskStatus =
        r.status === 'in_progress' || r.status === 'completed' || r.status === 'pending'
          ? r.status
          : completed
            ? 'completed'
            : 'pending';

      return {
        id: r.id,
        title: r.title,
        description: r.description || undefined,
        category: r.category,
        priority: r.priority,
        status,
        project: r.project || undefined,
        milestone: r.milestone || undefined,
        subtasks: safeParseJson<SubtaskItem[] | undefined>(r.subtasks_json, undefined),
        tags: safeParseJson<string[] | undefined>(r.tags_json, undefined),
        progress: typeof r.progress === 'number' ? r.progress : undefined,
        startDate: r.start_date || undefined,
        dueDate: r.due_date,
        dueTime: r.due_time || undefined,
        repeat: r.repeat || undefined,
        pinned: Boolean(r.pinned),
        archived: Boolean(r.archived),
        sortOrder: typeof r.sort_order === 'number' ? r.sort_order : undefined,
        notes: r.notes || undefined,
        url: r.url || undefined,
        reminderEnabled: Boolean(r.reminder_enabled),
        reminderTime: r.reminder_time || undefined,
        notificationId: r.notification_id || undefined,
        completed,
        completedAt: r.completed_at || undefined,
        mediaUri: r.media_uri || undefined,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  },

  async insertTask(task: TaskItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT INTO tasks (
         id, title, description, category, priority, status, project, milestone,
         subtasks_json, tags_json, progress, start_date, due_date, due_time, repeat,
         pinned, archived, sort_order, notes, url,
         reminder_enabled, reminder_time, notification_id, completed, completed_at,
         media_uri, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        task.id,
        task.title,
        task.description || null,
        task.category,
        task.priority,
        task.status || (task.completed ? 'completed' : 'pending'),
        task.project || null,
        task.milestone || null,
        task.subtasks ? JSON.stringify(task.subtasks) : null,
        task.tags ? JSON.stringify(task.tags) : null,
        typeof task.progress === 'number' ? task.progress : null,
        task.startDate || null,
        task.dueDate,
        task.dueTime || null,
        task.repeat || null,
        task.pinned ? 1 : 0,
        task.archived ? 1 : 0,
        typeof task.sortOrder === 'number' ? task.sortOrder : null,
        task.notes || null,
        task.url || null,
        task.reminderEnabled ? 1 : 0,
        task.reminderTime || null,
        task.notificationId || null,
        task.completed ? 1 : 0,
        task.completedAt || null,
        task.mediaUri || null,
        task.createdAt,
        task.updatedAt,
      ]
    );
  },

  async updateTask(task: TaskItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `UPDATE tasks SET
         title = ?, description = ?, category = ?, priority = ?, status = ?,
         project = ?, milestone = ?, subtasks_json = ?, tags_json = ?, progress = ?,
         start_date = ?, due_date = ?, due_time = ?, repeat = ?, pinned = ?, archived = ?,
         sort_order = ?, notes = ?, url = ?, reminder_enabled = ?, reminder_time = ?,
         notification_id = ?, completed = ?, completed_at = ?, media_uri = ?, updated_at = ?
       WHERE id = ?;`,
      [
        task.title,
        task.description || null,
        task.category,
        task.priority,
        task.status || (task.completed ? 'completed' : 'pending'),
        task.project || null,
        task.milestone || null,
        task.subtasks ? JSON.stringify(task.subtasks) : null,
        task.tags ? JSON.stringify(task.tags) : null,
        typeof task.progress === 'number' ? task.progress : null,
        task.startDate || null,
        task.dueDate,
        task.dueTime || null,
        task.repeat || null,
        task.pinned ? 1 : 0,
        task.archived ? 1 : 0,
        typeof task.sortOrder === 'number' ? task.sortOrder : null,
        task.notes || null,
        task.url || null,
        task.reminderEnabled ? 1 : 0,
        task.reminderTime || null,
        task.notificationId || null,
        task.completed ? 1 : 0,
        task.completedAt || null,
        task.mediaUri || null,
        task.updatedAt,
        task.id,
      ]
    );
  },

  async deleteTask(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM tasks WHERE id = ?;', [id]);
  },

  async bulkInsertTasks(tasks: TaskItem[]): Promise<void> {
    if (tasks.length === 0) return;
    const db = await Database.getDatabaseAsync();
    for (const t of tasks) {
      await db.runAsync(
        `INSERT OR REPLACE INTO tasks (
           id, title, description, category, priority, status, project, milestone,
           subtasks_json, tags_json, progress, start_date, due_date, due_time, repeat,
           pinned, archived, sort_order, notes, url,
           reminder_enabled, reminder_time, notification_id, completed, completed_at,
           media_uri, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          t.id,
          t.title,
          t.description || null,
          t.category,
          t.priority,
          t.status || (t.completed ? 'completed' : 'pending'),
          t.project || null,
          t.milestone || null,
          t.subtasks ? JSON.stringify(t.subtasks) : null,
          t.tags ? JSON.stringify(t.tags) : null,
          typeof t.progress === 'number' ? t.progress : null,
          t.startDate || null,
          t.dueDate,
          t.dueTime || null,
          t.repeat || null,
          t.pinned ? 1 : 0,
          t.archived ? 1 : 0,
          typeof t.sortOrder === 'number' ? t.sortOrder : null,
          t.notes || null,
          t.url || null,
          t.reminderEnabled ? 1 : 0,
          t.reminderTime || null,
          t.notificationId || null,
          t.completed ? 1 : 0,
          t.completedAt || null,
          t.mediaUri || null,
          t.createdAt,
          t.updatedAt,
        ]
      );
    }
  },

  async clearAllTasks(): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM tasks;');
  },

  async countTasks(): Promise<number> {
    const db = await Database.getDatabaseAsync();
    const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM tasks;');
    return result?.count || 0;
  },

  async insertActivity(record: TaskActivityRecord): Promise<void> {
    try {
      const db = await Database.getDatabaseAsync();
      await db.runAsync(
        `INSERT INTO task_activity (id, task_id, action, summary, timestamp) VALUES (?, ?, ?, ?, ?);`,
        [record.id, record.taskId, record.action, record.summary, record.timestamp]
      );
    } catch {
      // Non-critical activity log
    }
  },

  async getRecentActivity(limit = 30): Promise<TaskActivityRecord[]> {
    try {
      const db = await Database.getDatabaseAsync();
      const rows = await db.getAllAsync<any>(
        `SELECT id, task_id, action, summary, timestamp FROM task_activity ORDER BY timestamp DESC LIMIT ?;`,
        [limit]
      );
      return rows.map((r) => ({
        id: r.id,
        taskId: r.task_id,
        action: r.action,
        summary: r.summary,
        timestamp: r.timestamp,
      }));
    } catch {
      return [];
    }
  },
};
