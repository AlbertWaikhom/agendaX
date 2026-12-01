import { Database } from '../database';
import { ExpenseItem, TransactionStatus, TransactionType, toPaise } from '../../types';

function mapRowToExpense(r: any): ExpenseItem {
  let tags: string[] | undefined;
  if (r.tags_json) {
    try {
      const parsed = JSON.parse(r.tags_json);
      if (Array.isArray(parsed)) tags = parsed;
    } catch {
      tags = undefined;
    }
  }

  const amount = Number(r.amount) || (r.amount_paise ? Number(r.amount_paise) / 100 : 0);
  const amountPaise =
    r.amount_paise !== null && r.amount_paise !== undefined
      ? Number(r.amount_paise)
      : toPaise(amount);

  return {
    id: r.id,
    title: r.title,
    amount,
    amountPaise,
    currency: r.currency || 'INR',
    type: (r.type as TransactionType) || 'expense',
    category: r.category,
    subcategory: r.subcategory || undefined,
    date: r.date,
    time: r.time || undefined,
    paymentMethod: r.payment_method || undefined,
    accountId: r.account_id || undefined,
    transferToAccountId: r.transfer_to_account_id || undefined,
    status: (r.status as TransactionStatus) || 'completed',
    isRecurring: Boolean(r.is_recurring),
    subscriptionId: r.subscription_id || undefined,
    providerBrandId: r.provider_brand_id || undefined,
    tags,
    notes: r.notes || undefined,
    transactionId: r.transaction_id || undefined,
    receiptUri: r.receipt_uri || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at || undefined,
  };
}

export const ExpenseRepository = {
  async getAllExpenses(): Promise<ExpenseItem[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, title, amount, amount_paise, currency, type, category, subcategory,
              date, time, payment_method, account_id, transfer_to_account_id, status,
              is_recurring, subscription_id, provider_brand_id, tags_json,
              notes, transaction_id, receipt_uri, created_at, updated_at
       FROM expenses ORDER BY date DESC, created_at DESC;`
    );
    return rows.map(mapRowToExpense);
  },

  async queryTransactionsPaginated(params: {
    startDate?: string;
    endDate?: string;
    type?: string;
    category?: string;
    accountId?: string;
    limit?: number;
    offset?: number;
  }): Promise<ExpenseItem[]> {
    const db = await Database.getDatabaseAsync();
    const clauses: string[] = [];
    const args: any[] = [];

    if (params.startDate) {
      clauses.push('date >= ?');
      args.push(params.startDate);
    }
    if (params.endDate) {
      clauses.push('date <= ?');
      args.push(params.endDate);
    }
    if (params.type && params.type !== 'all') {
      clauses.push("COALESCE(type, 'expense') = ?");
      args.push(params.type);
    }
    if (params.category && params.category !== 'All') {
      clauses.push('category = ?');
      args.push(params.category);
    }
    if (params.accountId && params.accountId !== 'All') {
      clauses.push('account_id = ?');
      args.push(params.accountId);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limitSql = params.limit ? `LIMIT ${Number(params.limit)} OFFSET ${Number(params.offset || 0)}` : '';

    const rows = await db.getAllAsync<any>(
      `SELECT id, title, amount, amount_paise, currency, type, category, subcategory,
              date, time, payment_method, account_id, transfer_to_account_id, status,
              is_recurring, subscription_id, provider_brand_id, tags_json,
              notes, transaction_id, receipt_uri, created_at, updated_at
       FROM expenses ${whereSql} ORDER BY date DESC, created_at DESC ${limitSql};`,
      args
    );
    return rows.map(mapRowToExpense);
  },

  async getPeriodAggregation(
    startDate: string,
    endDate: string
  ): Promise<{
    expensePaise: number;
    incomePaise: number;
    transferPaise: number;
    count: number;
  }> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<{
      tx_type: string;
      total_paise: number;
      cnt: number;
    }>(
      `SELECT COALESCE(type, 'expense') as tx_type,
              COALESCE(SUM(COALESCE(amount_paise, CAST(ROUND(amount * 100) AS INTEGER))), 0) as total_paise,
              COUNT(*) as cnt
       FROM expenses
       WHERE date >= ? AND date <= ?
       GROUP BY COALESCE(type, 'expense');`,
      [startDate, endDate]
    );

    let expensePaise = 0;
    let incomePaise = 0;
    let transferPaise = 0;
    let count = 0;
    for (const r of rows) {
      count += Number(r.cnt) || 0;
      if (r.tx_type === 'income') incomePaise += Number(r.total_paise) || 0;
      else if (r.tx_type === 'transfer') transferPaise += Number(r.total_paise) || 0;
      else expensePaise += Number(r.total_paise) || 0;
    }
    return { expensePaise, incomePaise, transferPaise, count };
  },

  async getCategoryAggregation(
    startDate: string,
    endDate: string,
    txType: TransactionType = 'expense'
  ): Promise<Array<{ category: string; totalPaise: number; count: number }>> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<{
      category: string;
      total_paise: number;
      cnt: number;
    }>(
      `SELECT category,
              COALESCE(SUM(COALESCE(amount_paise, CAST(ROUND(amount * 100) AS INTEGER))), 0) as total_paise,
              COUNT(*) as cnt
       FROM expenses
       WHERE date >= ? AND date <= ? AND COALESCE(type, 'expense') = ?
       GROUP BY category
       ORDER BY total_paise DESC;`,
      [startDate, endDate, txType]
    );
    return rows.map((r) => ({
      category: r.category,
      totalPaise: Number(r.total_paise) || 0,
      count: Number(r.cnt) || 0,
    }));
  },

  async explainDateRangeQueryPlan(startDate: string, endDate: string): Promise<string[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<{ detail: string }>(
      `EXPLAIN QUERY PLAN
       SELECT COALESCE(SUM(amount_paise), 0)
       FROM expenses
       WHERE type = 'expense' AND date >= ? AND date <= ?;`,
      [startDate, endDate]
    );
    return rows.map((r) => r.detail);
  },

  async insertExpense(expense: ExpenseItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    const amountPaise = expense.amountPaise ?? toPaise(expense.amount);
    await db.runAsync(
      `INSERT INTO expenses (
         id, title, amount, amount_paise, currency, type, category, subcategory,
         date, time, payment_method, account_id, transfer_to_account_id, status,
         is_recurring, subscription_id, provider_brand_id, tags_json,
         notes, transaction_id, receipt_uri, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        expense.id,
        expense.title,
        expense.amount,
        amountPaise,
        expense.currency || 'INR',
        expense.type || 'expense',
        expense.category,
        expense.subcategory || null,
        expense.date,
        expense.time || null,
        expense.paymentMethod || null,
        expense.accountId || null,
        expense.transferToAccountId || null,
        expense.status || 'completed',
        expense.isRecurring ? 1 : 0,
        expense.subscriptionId || null,
        expense.providerBrandId || null,
        expense.tags && expense.tags.length > 0 ? JSON.stringify(expense.tags) : null,
        expense.notes || null,
        expense.transactionId || null,
        expense.receiptUri || null,
        expense.createdAt,
        expense.updatedAt || null,
      ]
    );
  },

  async updateExpense(expense: ExpenseItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    const amountPaise = expense.amountPaise ?? toPaise(expense.amount);
    await db.runAsync(
      `UPDATE expenses SET
         title = ?, amount = ?, amount_paise = ?, currency = ?, type = ?, category = ?, subcategory = ?,
         date = ?, time = ?, payment_method = ?, account_id = ?, transfer_to_account_id = ?, status = ?,
         is_recurring = ?, subscription_id = ?, provider_brand_id = ?, tags_json = ?,
         notes = ?, transaction_id = ?, receipt_uri = ?, updated_at = ?
       WHERE id = ?;`,
      [
        expense.title,
        expense.amount,
        amountPaise,
        expense.currency || 'INR',
        expense.type || 'expense',
        expense.category,
        expense.subcategory || null,
        expense.date,
        expense.time || null,
        expense.paymentMethod || null,
        expense.accountId || null,
        expense.transferToAccountId || null,
        expense.status || 'completed',
        expense.isRecurring ? 1 : 0,
        expense.subscriptionId || null,
        expense.providerBrandId || null,
        expense.tags && expense.tags.length > 0 ? JSON.stringify(expense.tags) : null,
        expense.notes || null,
        expense.transactionId || null,
        expense.receiptUri || null,
        expense.updatedAt || null,
        expense.id,
      ]
    );
  },

  async bulkUpdateCategory(ids: string[], category: string): Promise<void> {
    if (ids.length === 0) return;
    const db = await Database.getDatabaseAsync();
    const now = new Date().toISOString();
    const placeholders = ids.map(() => '?').join(', ');
    await db.runAsync(
      `UPDATE expenses SET category = ?, updated_at = ? WHERE id IN (${placeholders});`,
      [category, now, ...ids]
    );
  },

  async bulkDeleteExpenses(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const db = await Database.getDatabaseAsync();
    const placeholders = ids.map(() => '?').join(', ');
    await db.runAsync(`DELETE FROM expenses WHERE id IN (${placeholders});`, ids);
  },

  async deleteExpense(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
  },

  async bulkInsertExpenses(expenses: ExpenseItem[]): Promise<void> {
    if (expenses.length === 0) return;
    const db = await Database.getDatabaseAsync();
    for (const exp of expenses) {
      const amountPaise = exp.amountPaise ?? toPaise(exp.amount);
      await db.runAsync(
        `INSERT OR REPLACE INTO expenses (
           id, title, amount, amount_paise, currency, type, category, subcategory,
           date, time, payment_method, account_id, transfer_to_account_id, status,
           is_recurring, subscription_id, provider_brand_id, tags_json,
           notes, transaction_id, receipt_uri, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          exp.id,
          exp.title,
          exp.amount,
          amountPaise,
          exp.currency || 'INR',
          exp.type || 'expense',
          exp.category,
          exp.subcategory || null,
          exp.date,
          exp.time || null,
          exp.paymentMethod || null,
          exp.accountId || null,
          exp.transferToAccountId || null,
          exp.status || 'completed',
          exp.isRecurring ? 1 : 0,
          exp.subscriptionId || null,
          exp.providerBrandId || null,
          exp.tags && exp.tags.length > 0 ? JSON.stringify(exp.tags) : null,
          exp.notes || null,
          exp.transactionId || null,
          exp.receiptUri || null,
          exp.createdAt,
          exp.updatedAt || null,
        ]
      );
    }
  },

  async clearAllExpenses(): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM expenses;');
  },

  async countExpenses(): Promise<number> {
    const db = await Database.getDatabaseAsync();
    const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM expenses;');
    return result?.count || 0;
  },
};
