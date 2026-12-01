import { Platform } from 'react-native';
import { Database } from '../database';
import {
  AutoRecordMode,
  CategoryBudget,
  FinancialAccount,
  MonthlyBudget,
  SavingsContribution,
  SavingsGoal,
  SubscriptionFrequency,
  SubscriptionItem,
  SubscriptionKind,
  SubscriptionPayment,
  SubscriptionStatus,
} from '../../types/finance';
import { generateUniqueId } from '../../utils';

async function runAtomic(fn: () => Promise<void>): Promise<void> {
  const db = await Database.getDatabaseAsync();
  if (Platform.OS !== 'web' && typeof db.withTransactionAsync === 'function') {
    await db.withTransactionAsync(fn);
  } else {
    await fn();
  }
}

export const FinanceRepository = {
  // ---------------- FINANCIAL ACCOUNTS ----------------
  async getAllAccounts(): Promise<FinancialAccount[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, name, kind, opening_balance_paise, currency, color, icon, is_default, created_at, updated_at
       FROM financial_accounts ORDER BY is_default DESC, created_at ASC;`
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      openingBalancePaise: Number(r.opening_balance_paise) || 0,
      currency: r.currency || 'INR',
      color: r.color || '#4379DE',
      icon: r.icon || 'wallet',
      isDefault: Boolean(r.is_default),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  },

  async ensureDefaultAccounts(): Promise<FinancialAccount[]> {
    const existing = await this.getAllAccounts();
    if (existing.length > 0) return existing;

    const now = new Date().toISOString();
    const defaults: FinancialAccount[] = [
      {
        id: 'acc_upi_primary',
        name: 'Primary Bank / UPI',
        kind: 'UPI Account',
        openingBalancePaise: 0,
        currency: 'INR',
        color: '#4379DE',
        icon: 'landmark',
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'acc_cash_wallet',
        name: 'Cash Wallet',
        kind: 'Cash Wallet',
        openingBalancePaise: 0,
        currency: 'INR',
        color: '#27BF91',
        icon: 'wallet',
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      },
    ];
    for (const acc of defaults) {
      await this.upsertAccount(acc);
    }
    return defaults;
  },

  async upsertAccount(account: FinancialAccount): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT OR REPLACE INTO financial_accounts (
         id, name, kind, opening_balance_paise, currency, color, icon, is_default, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        account.id,
        account.name,
        account.kind,
        Math.round(account.openingBalancePaise),
        account.currency || 'INR',
        account.color || '#4379DE',
        account.icon || 'wallet',
        account.isDefault ? 1 : 0,
        account.createdAt,
        account.updatedAt,
      ]
    );
  },

  async deleteAccount(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM financial_accounts WHERE id = ?;', [id]);
  },

  // ---------------- BUDGETS & CATEGORY BUDGETS ----------------
  async getAllBudgets(): Promise<MonthlyBudget[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, name, year, month, total_paise, currency, rollover_enabled,
              alert_thresholds_json, created_at, updated_at
       FROM budgets ORDER BY year DESC, month DESC;`
    );
    return rows.map((r) => {
      let thresholds = [50, 75, 90, 100];
      if (r.alert_thresholds_json) {
        try {
          const parsed = JSON.parse(r.alert_thresholds_json);
          if (Array.isArray(parsed)) thresholds = parsed;
        } catch {}
      }
      return {
        id: r.id,
        name: r.name,
        year: Number(r.year),
        month: Number(r.month),
        totalPaise: Number(r.total_paise) || 0,
        currency: r.currency || 'INR',
        rolloverEnabled: Boolean(r.rollover_enabled),
        alertThresholds: thresholds,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  },

  async getAllCategoryBudgets(): Promise<CategoryBudget[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, budget_id, category, limit_paise, alert_threshold, updated_at
       FROM category_budgets ORDER BY limit_paise DESC;`
    );
    return rows.map((r) => ({
      id: r.id,
      budgetId: r.budget_id,
      category: r.category,
      limitPaise: Number(r.limit_paise) || 0,
      alertThreshold: Number(r.alert_threshold) || 80,
      updatedAt: r.updated_at,
    }));
  },

  async saveMonthlyBudgetWithCategories(
    budget: MonthlyBudget,
    categoryLimits: Array<{ category: string; limitPaise: number; alertThreshold?: number }>
  ): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await runAtomic(async () => {
      // Respect UNIQUE(year, month): reuse existing ID if same (year, month) exists
      const existing = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM budgets WHERE year = ? AND month = ?;',
        [budget.year, budget.month]
      );
      const effectiveId = existing?.id || budget.id;
      const now = new Date().toISOString();

      await db.runAsync(
        `INSERT OR REPLACE INTO budgets (
           id, name, year, month, total_paise, currency, rollover_enabled,
           alert_thresholds_json, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          effectiveId,
          budget.name,
          budget.year,
          budget.month,
          Math.round(budget.totalPaise),
          budget.currency || 'INR',
          budget.rolloverEnabled ? 1 : 0,
          JSON.stringify(budget.alertThresholds || [50, 75, 90, 100]),
          budget.createdAt || now,
          now,
        ]
      );

      await db.runAsync('DELETE FROM category_budgets WHERE budget_id = ?;', [effectiveId]);
      for (const item of categoryLimits) {
        if (item.limitPaise <= 0) continue;
        await db.runAsync(
          `INSERT INTO category_budgets (
             id, budget_id, category, limit_paise, alert_threshold, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?);`,
          [
            generateUniqueId('catb'),
            effectiveId,
            item.category,
            Math.round(item.limitPaise),
            item.alertThreshold ?? 80,
            now,
          ]
        );
      }
    });
  },

  async deleteBudget(budgetId: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await runAtomic(async () => {
      await db.runAsync('DELETE FROM category_budgets WHERE budget_id = ?;', [budgetId]);
      await db.runAsync('DELETE FROM budgets WHERE id = ?;', [budgetId]);
    });
  },

  // ---------------- SUBSCRIPTIONS & PAYMENTS ----------------
  async getAllSubscriptions(): Promise<SubscriptionItem[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, name, brand_id, custom_icon_uri, kind, category, amount_paise, currency,
              frequency, custom_interval_days, start_date, next_billing_date, payment_method,
              account_id, auto_renew, auto_record_mode, reminder_enabled, reminder_days_before,
              notification_id, trial_end_date, url, notes, status, last_billed_date,
              created_at, updated_at
       FROM subscriptions ORDER BY next_billing_date ASC;`
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      brandId: r.brand_id || undefined,
      customIconUri: r.custom_icon_uri || undefined,
      kind: (r.kind as SubscriptionKind) || 'subscription',
      category: r.category,
      amountPaise: Number(r.amount_paise) || 0,
      currency: r.currency || 'INR',
      frequency: (r.frequency as SubscriptionFrequency) || 'monthly',
      customIntervalDays: r.custom_interval_days ? Number(r.custom_interval_days) : undefined,
      startDate: r.start_date,
      nextBillingDate: r.next_billing_date,
      paymentMethod: r.payment_method || undefined,
      accountId: r.account_id || undefined,
      autoRenew: Boolean(r.auto_renew),
      autoRecordMode: (r.auto_record_mode as AutoRecordMode) || 'remind',
      reminderEnabled: Boolean(r.reminder_enabled),
      reminderDaysBefore: Number(r.reminder_days_before) || 3,
      notificationId: r.notification_id || undefined,
      trialEndDate: r.trial_end_date || undefined,
      url: r.url || undefined,
      notes: r.notes || undefined,
      status: (r.status as SubscriptionStatus) || 'active',
      lastBilledDate: r.last_billed_date || undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  },

  async upsertSubscription(sub: SubscriptionItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT OR REPLACE INTO subscriptions (
         id, name, brand_id, custom_icon_uri, kind, category, amount_paise, currency,
         frequency, custom_interval_days, start_date, next_billing_date, payment_method,
         account_id, auto_renew, auto_record_mode, reminder_enabled, reminder_days_before,
         notification_id, trial_end_date, url, notes, status, last_billed_date,
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        sub.id,
        sub.name,
        sub.brandId || null,
        sub.customIconUri || null,
        sub.kind || 'subscription',
        sub.category,
        Math.round(sub.amountPaise),
        sub.currency || 'INR',
        sub.frequency,
        sub.customIntervalDays || null,
        sub.startDate,
        sub.nextBillingDate,
        sub.paymentMethod || null,
        sub.accountId || null,
        sub.autoRenew ? 1 : 0,
        sub.autoRecordMode || 'remind',
        sub.reminderEnabled ? 1 : 0,
        sub.reminderDaysBefore ?? 3,
        sub.notificationId || null,
        sub.trialEndDate || null,
        sub.url || null,
        sub.notes || null,
        sub.status || 'active',
        sub.lastBilledDate || null,
        sub.createdAt,
        sub.updatedAt,
      ]
    );
  },

  async deleteSubscription(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM subscriptions WHERE id = ?;', [id]);
  },

  async getAllSubscriptionPayments(): Promise<SubscriptionPayment[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, subscription_id, occurrence_key, amount_paise, paid_date, expense_id, status, created_at
       FROM subscription_payments ORDER BY paid_date DESC;`
    );
    return rows.map((r) => ({
      id: r.id,
      subscriptionId: r.subscription_id,
      occurrenceKey: r.occurrence_key,
      amountPaise: Number(r.amount_paise) || 0,
      paidDate: r.paid_date,
      expenseId: r.expense_id || undefined,
      status: r.status || 'paid',
      createdAt: r.created_at,
    }));
  },

  async insertSubscriptionPayment(payment: SubscriptionPayment): Promise<boolean> {
    const db = await Database.getDatabaseAsync();
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM subscription_payments WHERE occurrence_key = ?;',
      [payment.occurrenceKey]
    );
    if (existing) return false;

    await db.runAsync(
      `INSERT INTO subscription_payments (
         id, subscription_id, occurrence_key, amount_paise, paid_date, expense_id, status, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        payment.id,
        payment.subscriptionId,
        payment.occurrenceKey,
        Math.round(payment.amountPaise),
        payment.paidDate,
        payment.expenseId || null,
        payment.status,
        payment.createdAt,
      ]
    );
    return true;
  },

  // ---------------- SAVINGS GOALS ----------------
  async getAllSavingsGoals(): Promise<SavingsGoal[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, name, target_paise, saved_paise, target_date, icon, color, created_at, updated_at
       FROM savings_goals ORDER BY created_at DESC;`
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      targetPaise: Number(r.target_paise) || 0,
      savedPaise: Number(r.saved_paise) || 0,
      targetDate: r.target_date || undefined,
      icon: r.icon || 'piggy-bank',
      color: r.color || '#27BF91',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  },

  async upsertSavingsGoal(goal: SavingsGoal): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT OR REPLACE INTO savings_goals (
         id, name, target_paise, saved_paise, target_date, icon, color, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        goal.id,
        goal.name,
        Math.round(goal.targetPaise),
        Math.round(goal.savedPaise),
        goal.targetDate || null,
        goal.icon || 'piggy-bank',
        goal.color || '#27BF91',
        goal.createdAt,
        goal.updatedAt,
      ]
    );
  },

  async deleteSavingsGoal(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await runAtomic(async () => {
      await db.runAsync('DELETE FROM savings_contributions WHERE goal_id = ?;', [id]);
      await db.runAsync('DELETE FROM savings_goals WHERE id = ?;', [id]);
    });
  },

  async getAllSavingsContributions(): Promise<SavingsContribution[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, goal_id, amount_paise, date, account_id, note, created_at
       FROM savings_contributions ORDER BY date DESC, created_at DESC;`
    );
    return rows.map((r) => ({
      id: r.id,
      goalId: r.goal_id,
      amountPaise: Number(r.amount_paise) || 0,
      date: r.date,
      accountId: r.account_id || undefined,
      note: r.note || undefined,
      createdAt: r.created_at,
    }));
  },

  async addSavingsContribution(contrib: SavingsContribution): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await runAtomic(async () => {
      await db.runAsync(
        `INSERT INTO savings_contributions (id, goal_id, amount_paise, date, account_id, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          contrib.id,
          contrib.goalId,
          Math.round(contrib.amountPaise),
          contrib.date,
          contrib.accountId || null,
          contrib.note || null,
          contrib.createdAt,
        ]
      );
      await db.runAsync(
        'UPDATE savings_goals SET saved_paise = saved_paise + ?, updated_at = ? WHERE id = ?;',
        [Math.round(contrib.amountPaise), new Date().toISOString(), contrib.goalId]
      );
    });
  },

  // ---------------- PREFERENCES ----------------
  async getPreference<T = any>(key: string): Promise<T | null> {
    const db = await Database.getDatabaseAsync();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM financial_preferences WHERE key = ?;',
      [key]
    );
    if (!row) return null;
    try {
      return JSON.parse(row.value) as T;
    } catch {
      return null;
    }
  },

  async setPreference(key: string, value: any): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      'INSERT OR REPLACE INTO financial_preferences (key, value) VALUES (?, ?);',
      [key, JSON.stringify(value)]
    );
  },
};
