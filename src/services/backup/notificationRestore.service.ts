import { Platform } from 'react-native';
import { TaskRepository } from '../../database/repositories/taskRepository';
import { EventRepository } from '../../database/repositories/eventRepository';
import { FinanceRepository } from '../../database/repositories/financeRepository';
import { NotificationService } from '../notificationService';
import { scheduleSubscriptionNotification } from '../recurringPaymentsService';

/**
 * Recreates local scheduled notifications on the new device after a workspace restore
 * (since OS notification IDs are device-local and cannot be migrated verbatim).
 */
export async function rescheduleNotificationsAfterRestore(reminderSound?: string): Promise<{
  rescheduledTasks: number;
  rescheduledEvents: number;
  rescheduledSubscriptions: number;
}> {
  if (Platform.OS === 'web') {
    return { rescheduledTasks: 0, rescheduledEvents: 0, rescheduledSubscriptions: 0 };
  }

  let rescheduledTasks = 0;
  let rescheduledEvents = 0;
  let rescheduledSubscriptions = 0;

  try {
    const [tasks, events, subs] = await Promise.all([
      TaskRepository.getAllTasks(),
      EventRepository.getAllEvents(),
      FinanceRepository.getAllSubscriptions().catch(() => []),
    ]);

    for (const task of tasks) {
      if (!task.completed && !task.archived && task.reminderEnabled) {
        const newNotifId = await NotificationService.scheduleReminder({
          title: `Task Reminder: ${task.title}`,
          body: task.description || `Due ${task.dueDate}`,
          date: task.dueDate,
          time: task.dueTime,
          reminderTime: task.reminderTime,
          type: 'task',
          referenceId: task.id,
          sound: reminderSound,
        });
        if (newNotifId) {
          await TaskRepository.updateTask({ ...task, notificationId: newNotifId });
          rescheduledTasks++;
        }
      }
    }

    for (const evt of events) {
      if (evt.reminderEnabled) {
        const newNotifId = await NotificationService.scheduleReminder({
          title: `Event: ${evt.name}`,
          body: evt.location || evt.description || `Starts at ${evt.startTime}`,
          date: evt.date,
          time: evt.startTime,
          reminderTime: evt.reminderTime,
          type: 'event',
          referenceId: evt.id,
          sound: reminderSound,
        });
        if (newNotifId) {
          await EventRepository.updateEvent({ ...evt, notificationId: newNotifId });
          rescheduledEvents++;
        }
      }
    }

    for (const sub of subs) {
      if (sub.status === 'active' && sub.reminderEnabled) {
        const newNotifId = await scheduleSubscriptionNotification(sub);
        if (newNotifId) {
          await FinanceRepository.upsertSubscription({ ...sub, notificationId: newNotifId });
          rescheduledSubscriptions++;
        }
      }
    }
  } catch (e) {
    console.warn('[NotificationRestore] Rescheduling warning:', e);
  }

  return { rescheduledTasks, rescheduledEvents, rescheduledSubscriptions };
}
