import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  SubscriptionFrequency,
  SubscriptionItem,
  SubscriptionPayment,
  fromPaise,
} from '../types/finance';
import { ExpenseItem } from '../types';
import { FinanceRepository } from '../database/repositories/financeRepository';
import { ExpenseRepository } from '../database/repositories/expenseRepository';
import { generateUniqueId, getTodayDateString } from '../utils';
import { formatYMD, parseYMD } from './financialAnalyticsService';

export function advanceBillingDate(
  dateStr: string,
  frequency: SubscriptionFrequency,
  customIntervalDays?: number,
  anchorDay?: number
): string {
  const d = parseYMD(dateStr);
  const y = d.getFullYear();
  const m = d.getMonth();
  const day = anchorDay || d.getDate();

  const addMonthsClamped = (monthsToAdd: number): string => {
    const targetMonthDate = new Date(y, m + monthsToAdd, 1);
    const maxDays = new Date(
      targetMonthDate.getFullYear(),
      targetMonthDate.getMonth() + 1,
      0
    ).getDate();
    return formatYMD(
      new Date(
        targetMonthDate.getFullYear(),
        targetMonthDate.getMonth(),
        Math.min(day, maxDays)
      )
    );
  };

  switch (frequency) {
    case 'weekly':
      return formatYMD(new Date(y, m, d.getDate() + 7));
    case 'quarterly':
      return addMonthsClamped(3);
    case 'biannually':
      return addMonthsClamped(6);
    case 'annually':
      return addMonthsClamped(12);
    case 'custom':
      return formatYMD(new Date(y, m, d.getDate() + Math.max(1, customIntervalDays || 30)));
    case 'monthly':
    default:
      return addMonthsClamped(1);
  }
}

export async function scheduleSubscriptionNotification(
  sub: SubscriptionItem
): Promise<string | undefined> {
  if (Platform.OS === 'web' || !sub.reminderEnabled || sub.status !== 'active') {
    return undefined;
  }
  try {
    const due = parseYMD(sub.nextBillingDate);
    const triggerDate = new Date(
      due.getFullYear(),
      due.getMonth(),
      due.getDate() - Math.max(0, sub.reminderDaysBefore ?? 3),
      9,
      0,
      0
    );
    if (triggerDate.getTime() <= Date.now()) return undefined;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Upcoming ${sub.kind === 'bill' ? 'Bill' : 'Subscription'}: ${sub.name}`,
        body: `₹${fromPaise(sub.amountPaise).toLocaleString('en-IN')} due on ${sub.nextBillingDate}`,
        data: { type: 'subscription', referenceId: sub.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });
    return id;
  } catch {
    return undefined;
  }
}

export interface RecurringSyncResult {
  createdExpenses: ExpenseItem[];
  recordedPayments: SubscriptionPayment[];
  updatedSubscriptions: SubscriptionItem[];
}

/**
 * Processes due active subscriptions idempotently when app opens or subscription settings change.
 * Uses unique occurrence_key (`subId_YYYY-MM-DD`) so duplicate charges are impossible even across restarts.
 */
export async function processDueRecurringPayments(
  subscriptions: SubscriptionItem[],
  notificationsEnabled = true
): Promise<RecurringSyncResult> {
  const todayStr = getTodayDateString();
  const createdExpenses: ExpenseItem[] = [];
  const recordedPayments: SubscriptionPayment[] = [];
  const updatedSubscriptions: SubscriptionItem[] = [];

  for (const sub of subscriptions) {
    if (sub.status !== 'active') continue;
    if (!sub.nextBillingDate || sub.nextBillingDate > todayStr) continue;

    // Only auto/pending modes materialize ledger rows automatically; 'remind' leaves manual confirmation
    if (sub.autoRecordMode === 'remind') {
      continue;
    }

    const anchorDay = Number(sub.startDate.slice(8, 10)) || Number(sub.nextBillingDate.slice(8, 10)) || 1;
    let cursorDate = sub.nextBillingDate;
    let guard = 0;
    let lastBilled = sub.lastBilledDate;

    while (cursorDate <= todayStr && guard < 24) {
      guard += 1;
      const occurrenceKey = `${sub.id}_${cursorDate}`;
      const now = new Date().toISOString();
      const expenseId = generateUniqueId('exp');

      const payment: SubscriptionPayment = {
        id: generateUniqueId('subpay'),
        subscriptionId: sub.id,
        occurrenceKey,
        amountPaise: sub.amountPaise,
        paidDate: cursorDate,
        expenseId,
        status: sub.autoRecordMode === 'pending' ? 'pending' : 'paid',
        createdAt: now,
      };

      const inserted = await FinanceRepository.insertSubscriptionPayment(payment);
      if (inserted) {
        const exp: ExpenseItem = {
          id: expenseId,
          title: sub.name,
          amount: fromPaise(sub.amountPaise),
          amountPaise: sub.amountPaise,
          currency: sub.currency || 'INR',
          type: 'expense',
          category: sub.category || 'Subscriptions',
          subcategory: sub.kind === 'bill' ? 'Recurring Bill' : 'Subscription',
          date: cursorDate,
          paymentMethod: sub.paymentMethod || 'UPI',
          accountId: sub.accountId,
          status: sub.autoRecordMode === 'pending' ? 'pending' : 'completed',
          isRecurring: true,
          subscriptionId: sub.id,
          providerBrandId: sub.brandId,
          tags: [sub.kind === 'bill' ? 'Bill' : 'Subscription', 'Recurring'],
          notes: `Recurring ${sub.frequency} payment (${sub.name})`,
          createdAt: now,
          updatedAt: now,
        };
        await ExpenseRepository.insertExpense(exp);
        createdExpenses.push(exp);
        recordedPayments.push(payment);
      }

      lastBilled = cursorDate;
      cursorDate = advanceBillingDate(
        cursorDate,
        sub.frequency,
        sub.customIntervalDays,
        anchorDay
      );
    }

    if (cursorDate !== sub.nextBillingDate || lastBilled !== sub.lastBilledDate) {
      const updatedSub: SubscriptionItem = {
        ...sub,
        nextBillingDate: cursorDate,
        lastBilledDate: lastBilled,
        updatedAt: new Date().toISOString(),
      };
      if (notificationsEnabled && updatedSub.reminderEnabled) {
        updatedSub.notificationId = await scheduleSubscriptionNotification(updatedSub);
      }
      await FinanceRepository.upsertSubscription(updatedSub);
      updatedSubscriptions.push(updatedSub);
    }
  }

  return { createdExpenses, recordedPayments, updatedSubscriptions };
}
