import {
  CategoryBudget,
  DateFilterPreset,
  ExpenseFilterState,
  FinancialAccount,
  MonthlyBudget,
  SubscriptionItem,
  toPaise,
} from '../types/finance';
import { ExpenseItem } from '../types';
import { EXPENSE_CATEGORY_COLORS, INCOME_CATEGORY_COLORS } from './expenseService';
import { getTodayDateString } from '../utils';

export interface ResolvedDateRange {
  startDate: string;
  endDate: string;
  label: string;
  daysCount: number;
  isCurrentMonth: boolean;
  remainingDaysInMonth: number;
  budgetYear: number;
  budgetMonth: number | 'ALL';
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatYMD(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseYMD(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function daysBetweenInclusive(start: string, end: string): number {
  const a = parseYMD(start).getTime();
  const b = parseYMD(end).getTime();
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}

export function createDefaultFilters(): ExpenseFilterState {
  const now = new Date();
  return {
    datePreset: 'month_year',
    selectedYear: now.getFullYear(),
    selectedMonth: now.getMonth() + 1,
    transactionType: 'all',
    category: 'All',
    subcategory: 'All',
    paymentMethod: 'All',
    accountId: 'All',
    recurringOnly: 'all',
    status: 'all',
    tag: 'All',
    providerBrandId: 'All',
    searchQuery: '',
  };
}

export function resolveDateRange(filters: ExpenseFilterState): ResolvedDateRange {
  const today = new Date();
  const todayYMD = formatYMD(today);
  const ty = today.getFullYear();
  const tm = today.getMonth() + 1;

  const makeMonthRange = (y: number, m: number) => {
    const start = `${y}-${pad2(m)}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const end = `${y}-${pad2(m)}-${pad2(lastDay)}`;
    const label = new Date(y, m - 1, 1).toLocaleString('default', {
      month: 'short',
      year: 'numeric',
    });
    const isCur = y === ty && m === tm;
    const rem = isCur ? Math.max(0, lastDay - today.getDate()) : 0;
    return {
      startDate: start,
      endDate: end,
      label,
      daysCount: lastDay,
      isCurrentMonth: isCur,
      remainingDaysInMonth: rem,
      budgetYear: y,
      budgetMonth: m,
    };
  };

  switch (filters.datePreset) {
    case 'today':
      return {
        startDate: todayYMD,
        endDate: todayYMD,
        label: 'Today',
        daysCount: 1,
        isCurrentMonth: true,
        remainingDaysInMonth: 0,
        budgetYear: ty,
        budgetMonth: tm,
      };
    case 'yesterday': {
      const yest = new Date(ty, tm - 1, today.getDate() - 1);
      const d = formatYMD(yest);
      return {
        startDate: d,
        endDate: d,
        label: 'Yesterday',
        daysCount: 1,
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: yest.getFullYear(),
        budgetMonth: yest.getMonth() + 1,
      };
    }
    case 'this_week': {
      const dayOfWeek = today.getDay();
      const startD = new Date(ty, tm - 1, today.getDate() - dayOfWeek);
      const endD = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate() + 6);
      const s = formatYMD(startD);
      const e = formatYMD(endD);
      return {
        startDate: s,
        endDate: e,
        label: 'This Week',
        daysCount: 7,
        isCurrentMonth: true,
        remainingDaysInMonth: Math.max(0, 6 - dayOfWeek),
        budgetYear: ty,
        budgetMonth: tm,
      };
    }
    case 'last_week': {
      const dayOfWeek = today.getDay();
      const startD = new Date(ty, tm - 1, today.getDate() - dayOfWeek - 7);
      const endD = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate() + 6);
      return {
        startDate: formatYMD(startD),
        endDate: formatYMD(endD),
        label: 'Last Week',
        daysCount: 7,
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: startD.getFullYear(),
        budgetMonth: startD.getMonth() + 1,
      };
    }
    case 'this_month':
      return makeMonthRange(ty, tm);
    case 'last_month': {
      const prev = new Date(ty, tm - 2, 1);
      return makeMonthRange(prev.getFullYear(), prev.getMonth() + 1);
    }
    case 'last_3_months': {
      const sD = new Date(ty, tm - 3, 1);
      const lastDay = new Date(ty, tm, 0).getDate();
      const startDate = formatYMD(sD);
      const endDate = `${ty}-${pad2(tm)}-${pad2(lastDay)}`;
      return {
        startDate,
        endDate,
        label: 'Last 3 Months',
        daysCount: daysBetweenInclusive(startDate, endDate),
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: ty,
        budgetMonth: tm,
      };
    }
    case 'last_6_months': {
      const sD = new Date(ty, tm - 6, 1);
      const lastDay = new Date(ty, tm, 0).getDate();
      const startDate = formatYMD(sD);
      const endDate = `${ty}-${pad2(tm)}-${pad2(lastDay)}`;
      return {
        startDate,
        endDate,
        label: 'Last 6 Months',
        daysCount: daysBetweenInclusive(startDate, endDate),
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: ty,
        budgetMonth: tm,
      };
    }
    case 'this_year':
      return {
        startDate: `${ty}-01-01`,
        endDate: `${ty}-12-31`,
        label: `Year ${ty}`,
        daysCount: 365,
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: ty,
        budgetMonth: 'ALL',
      };
    case 'last_year':
      return {
        startDate: `${ty - 1}-01-01`,
        endDate: `${ty - 1}-12-31`,
        label: `Year ${ty - 1}`,
        daysCount: 365,
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: ty - 1,
        budgetMonth: 'ALL',
      };
    case 'all_time':
      return {
        startDate: '1970-01-01',
        endDate: '2099-12-31',
        label: 'All Time',
        daysCount: 365,
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: filters.selectedYear,
        budgetMonth: filters.selectedMonth,
      };
    case 'custom': {
      const s = filters.customStartDate || `${filters.selectedYear}-01-01`;
      const e = filters.customEndDate || todayYMD;
      return {
        startDate: s <= e ? s : e,
        endDate: s <= e ? e : s,
        label: `${s} -> ${e}`,
        daysCount: daysBetweenInclusive(s <= e ? s : e, s <= e ? e : s),
        isCurrentMonth: false,
        remainingDaysInMonth: 0,
        budgetYear: Number(s.slice(0, 4)) || filters.selectedYear,
        budgetMonth: Number(s.slice(5, 7)) || filters.selectedMonth,
      };
    }
    case 'month_year':
    default: {
      if (filters.selectedMonth === 'ALL') {
        const y = filters.selectedYear;
        const isCurY = y === ty;
        const yearEnd = `${y}-12-31`;
        const remDays = isCurY
          ? Math.max(0, daysBetweenInclusive(todayYMD, yearEnd) - 1)
          : 0;
        return {
          startDate: `${y}-01-01`,
          endDate: yearEnd,
          label: `Year ${y}`,
          daysCount: y % 4 === 0 ? 366 : 365,
          isCurrentMonth: isCurY,
          remainingDaysInMonth: remDays,
          budgetYear: y,
          budgetMonth: 'ALL',
        };
      }
      return makeMonthRange(filters.selectedYear, filters.selectedMonth);
    }
  }
}

export function getExpensePaise(item: ExpenseItem): number {
  return item.amountPaise !== undefined && item.amountPaise !== null
    ? Number(item.amountPaise)
    : toPaise(Number(item.amount) || 0);
}

export function filterTransactions(
  transactions: ExpenseItem[],
  filters: ExpenseFilterState,
  range?: ResolvedDateRange
): ExpenseItem[] {
  const r = range || resolveDateRange(filters);
  const q = filters.searchQuery.trim().toLowerCase();

  return transactions.filter((item) => {
    if (item.date < r.startDate || item.date > r.endDate) return false;

    const itemType = item.type || 'expense';
    if (filters.transactionType !== 'all' && itemType !== filters.transactionType) return false;

    if (filters.category !== 'All' && item.category !== filters.category) return false;

    if (
      filters.subcategory !== 'All' &&
      (item.subcategory || '').toLowerCase() !== filters.subcategory.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.paymentMethod !== 'All' &&
      (item.paymentMethod || '') !== filters.paymentMethod
    ) {
      return false;
    }

    if (
      filters.accountId !== 'All' &&
      item.accountId !== filters.accountId &&
      item.transferToAccountId !== filters.accountId
    ) {
      return false;
    }

    if (filters.minAmount !== undefined && item.amount < filters.minAmount) return false;
    if (filters.maxAmount !== undefined && item.amount > filters.maxAmount) return false;

    if (filters.recurringOnly === 'recurring' && !item.isRecurring) return false;
    if (filters.recurringOnly === 'one_time' && item.isRecurring) return false;

    const itemStatus = item.status || 'completed';
    if (filters.status !== 'all' && itemStatus !== filters.status) return false;

    if (filters.tag !== 'All' && !(item.tags || []).includes(filters.tag)) return false;

    if (
      filters.providerBrandId !== 'All' &&
      item.providerBrandId !== filters.providerBrandId
    ) {
      return false;
    }

    if (q) {
      const hit =
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.subcategory || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q) ||
        (item.paymentMethod || '').toLowerCase().includes(q) ||
        (item.transactionId || '').toLowerCase().includes(q) ||
        (item.tags || []).some((t) => t.toLowerCase().includes(q));
      if (!hit) return false;
    }

    return true;
  });
}

export function getMonthlyEquivalentPaise(sub: SubscriptionItem): number {
  const amt = sub.amountPaise || 0;
  switch (sub.frequency) {
    case 'weekly':
      return Math.round((amt * 52) / 12);
    case 'quarterly':
      return Math.round(amt / 3);
    case 'biannually':
      return Math.round(amt / 6);
    case 'annually':
      return Math.round(amt / 12);
    case 'custom': {
      const days = Math.max(1, sub.customIntervalDays || 30);
      return Math.round((amt * 30.4375) / days);
    }
    case 'monthly':
    default:
      return amt;
  }
}

export function computeBudgetForPeriod(
  budgets: MonthlyBudget[],
  categoryBudgets: CategoryBudget[],
  year: number,
  month: number | 'ALL',
  allTransactions: ExpenseItem[]
): {
  configuredBudget: MonthlyBudget | null;
  effectiveBudgetPaise: number;
  rolloverBonusPaise: number;
  categoryAllocations: CategoryBudget[];
  isConfigured: boolean;
} {
  if (month === 'ALL') {
    const yearBudgets = budgets.filter((b) => b.year === year && b.month >= 1 && b.month <= 12);
    const totalPaise = yearBudgets.reduce((s, b) => s + b.totalPaise, 0);
    // Aggregate category limits across configured months in that year
    const catMap = new Map<string, number>();
    const yearIds = new Set(yearBudgets.map((b) => b.id));
    categoryBudgets
      .filter((cb) => yearIds.has(cb.budgetId))
      .forEach((cb) => {
        catMap.set(cb.category, (catMap.get(cb.category) || 0) + cb.limitPaise);
      });
    const aggregatedCats: CategoryBudget[] = Array.from(catMap.entries()).map(
      ([category, limitPaise]) => ({
        id: `yr_${year}_${category}`,
        budgetId: `yr_${year}`,
        category,
        limitPaise,
        alertThreshold: 80,
        updatedAt: '',
      })
    );
    return {
      configuredBudget: yearBudgets[0] || null,
      effectiveBudgetPaise: totalPaise,
      rolloverBonusPaise: 0,
      categoryAllocations: aggregatedCats,
      isConfigured: yearBudgets.length > 0,
    };
  }

  const exact = budgets.find((b) => b.year === year && b.month === month) || null;
  if (!exact) {
    return {
      configuredBudget: null,
      effectiveBudgetPaise: 0,
      rolloverBonusPaise: 0,
      categoryAllocations: [],
      isConfigured: false,
    };
  }

  let rolloverBonusPaise = 0;
  if (exact.rolloverEnabled) {
    const prevDate = new Date(year, month - 2, 1);
    const prevBudget = budgets.find(
      (b) => b.year === prevDate.getFullYear() && b.month === prevDate.getMonth() + 1
    );
    if (prevBudget) {
      const prevKey = `${prevDate.getFullYear()}-${pad2(prevDate.getMonth() + 1)}`;
      const prevSpentPaise = allTransactions
        .filter((t) => t.date.startsWith(prevKey) && (t.type || 'expense') === 'expense')
        .reduce((s, t) => s + getExpensePaise(t), 0);
      rolloverBonusPaise = Math.max(0, prevBudget.totalPaise - prevSpentPaise);
    }
  }

  return {
    configuredBudget: exact,
    effectiveBudgetPaise: exact.totalPaise + rolloverBonusPaise,
    rolloverBonusPaise,
    categoryAllocations: categoryBudgets.filter((cb) => cb.budgetId === exact.id),
    isConfigured: true,
  };
}

export function computeAccountBalances(
  accounts: FinancialAccount[],
  transactions: ExpenseItem[]
): Array<FinancialAccount & { currentBalancePaise: number; transactionCount: number }> {
  return accounts.map((acc) => {
    let deltaPaise = 0;
    let count = 0;

    for (const tx of transactions) {
      const amtPaise = getExpensePaise(tx);
      const tType = tx.type || 'expense';
      if (tType === 'income' && tx.accountId === acc.id) {
        deltaPaise += amtPaise;
        count += 1;
      } else if (tType === 'expense' && tx.accountId === acc.id) {
        deltaPaise -= amtPaise;
        count += 1;
      } else if (tType === 'transfer') {
        if (tx.accountId === acc.id) {
          deltaPaise -= amtPaise;
          count += 1;
        }
        if (tx.transferToAccountId === acc.id) {
          deltaPaise += amtPaise;
          count += 1;
        }
      }
    }

    return {
      ...acc,
      currentBalancePaise: acc.openingBalancePaise + deltaPaise,
      transactionCount: count,
    };
  });
}

export function computeSpendingSeries(
  transactions: ExpenseItem[],
  range: ResolvedDateRange,
  granularity: 'daily' | 'weekly' | 'monthly' | 'annual'
): Array<{ key: string; label: string; expensePaise: number; incomePaise: number }> {
  const onlyRelevant = transactions.filter((t) => (t.type || 'expense') !== 'transfer');

  if (granularity === 'daily') {
    const start = parseYMD(range.startDate);
    const totalDays = Math.min(31, range.daysCount);
    const buckets = new Map<string, { exp: number; inc: number; label: string }>();

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const key = formatYMD(d);
      buckets.set(key, { exp: 0, inc: 0, label: String(d.getDate()) });
    }
    for (const tx of onlyRelevant) {
      const bucket = buckets.get(tx.date);
      if (!bucket) continue;
      if ((tx.type || 'expense') === 'income') bucket.inc += getExpensePaise(tx);
      else bucket.exp += getExpensePaise(tx);
    }
    return Array.from(buckets.entries()).map(([key, v]) => ({
      key,
      label: v.label,
      expensePaise: v.exp,
      incomePaise: v.inc,
    }));
  }

  if (granularity === 'weekly') {
    const buckets = [
      { key: 'W1', label: 'Wk 1', expensePaise: 0, incomePaise: 0 },
      { key: 'W2', label: 'Wk 2', expensePaise: 0, incomePaise: 0 },
      { key: 'W3', label: 'Wk 3', expensePaise: 0, incomePaise: 0 },
      { key: 'W4', label: 'Wk 4+', expensePaise: 0, incomePaise: 0 },
    ];
    for (const tx of onlyRelevant) {
      if (tx.date < range.startDate || tx.date > range.endDate) continue;
      const day = Number(tx.date.slice(8, 10)) || 1;
      const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
      if ((tx.type || 'expense') === 'income') buckets[idx].incomePaise += getExpensePaise(tx);
      else buckets[idx].expensePaise += getExpensePaise(tx);
    }
    return buckets;
  }

  if (granularity === 'annual') {
    const curYear = range.budgetYear;
    const years = [curYear - 3, curYear - 2, curYear - 1, curYear];
    return years.map((y) => {
      const prefix = String(y);
      let exp = 0;
      let inc = 0;
      for (const tx of onlyRelevant) {
        if (!tx.date.startsWith(prefix)) continue;
        if ((tx.type || 'expense') === 'income') inc += getExpensePaise(tx);
        else exp += getExpensePaise(tx);
      }
      return { key: prefix, label: prefix, expensePaise: exp, incomePaise: inc };
    });
  }

  // monthly (6-month trailing window ending at range.endDate's month)
  const endY = Number(range.endDate.slice(0, 4)) || new Date().getFullYear();
  const endM = Number(range.endDate.slice(5, 7)) || new Date().getMonth() + 1;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const count = range.budgetMonth === 'ALL' ? 12 : 6;
  const points: Array<{ key: string; label: string; expensePaise: number; incomePaise: number }> = [];

  for (let i = count - 1; i >= 0; i--) {
    const d = range.budgetMonth === 'ALL' ? new Date(range.budgetYear, 11 - i, 1) : new Date(endY, endM - 1 - i, 1);
    const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
    let exp = 0;
    let inc = 0;
    for (const tx of onlyRelevant) {
      if (!tx.date.startsWith(key)) continue;
      if ((tx.type || 'expense') === 'income') inc += getExpensePaise(tx);
      else exp += getExpensePaise(tx);
    }
    points.push({
      key,
      label: monthNames[d.getMonth()],
      expensePaise: exp,
      incomePaise: inc,
    });
  }
  return points;
}

export function computeBreakdownByCategory(
  transactions: ExpenseItem[],
  txType: 'expense' | 'income' = 'expense'
): Array<{ category: string; totalPaise: number; total: number; percentage: number; count: number; color: string }> {
  const items = transactions.filter((t) => (t.type || 'expense') === txType);
  const totalPaise = items.reduce((s, t) => s + getExpensePaise(t), 0);
  if (totalPaise === 0) return [];

  const colorMap = txType === 'income' ? INCOME_CATEGORY_COLORS : EXPENSE_CATEGORY_COLORS;
  const map = new Map<string, { paise: number; count: number }>();
  for (const t of items) {
    const cat = t.category || 'Others';
    const cur = map.get(cat) || { paise: 0, count: 0 };
    cur.paise += getExpensePaise(t);
    cur.count += 1;
    map.set(cat, cur);
  }

  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      totalPaise: v.paise,
      total: v.paise / 100,
      percentage: Math.round((v.paise / totalPaise) * 1000) / 10,
      count: v.count,
      color: colorMap[category] || '#635BDB',
    }))
    .sort((a, b) => b.totalPaise - a.totalPaise);
}

export function computePaymentMethodBreakdown(
  transactions: ExpenseItem[]
): Array<{ method: string; totalPaise: number; percentage: number; count: number }> {
  const expenses = transactions.filter((t) => (t.type || 'expense') === 'expense');
  const totalPaise = expenses.reduce((s, t) => s + getExpensePaise(t), 0);
  if (totalPaise === 0) return [];

  const map = new Map<string, { paise: number; count: number }>();
  for (const t of expenses) {
    const m = t.paymentMethod || 'Card';
    const cur = map.get(m) || { paise: 0, count: 0 };
    cur.paise += getExpensePaise(t);
    cur.count += 1;
    map.set(m, cur);
  }

  return Array.from(map.entries())
    .map(([method, v]) => ({
      method,
      totalPaise: v.paise,
      percentage: Math.round((v.paise / totalPaise) * 100),
      count: v.count,
    }))
    .sort((a, b) => b.totalPaise - a.totalPaise);
}

export function computeUpcomingPayments(subscriptions: SubscriptionItem[]): {
  upcomingItems: Array<SubscriptionItem & { daysUntil: number; statusLabel: string }>;
  totalUpcomingPaise: number;
  monthlyEquivalentPaise: number;
  annualEquivalentPaise: number;
  activeCount: number;
  trialEndingSoonCount: number;
} {
  const todayStr = getTodayDateString();
  const todayMs = parseYMD(todayStr).getTime();

  const activeSubs = subscriptions.filter((s) => s.status === 'active');
  const monthlyEquivalentPaise = activeSubs.reduce(
    (sum, s) => sum + getMonthlyEquivalentPaise(s),
    0
  );
  const annualEquivalentPaise = monthlyEquivalentPaise * 12;

  const upcomingItems = activeSubs
    .map((s) => {
      const diffDays = Math.round((parseYMD(s.nextBillingDate).getTime() - todayMs) / 86400000);
      let statusLabel = 'Upcoming';
      if (diffDays < 0) statusLabel = 'Overdue';
      else if (diffDays === 0) statusLabel = 'Due Today';
      else if (diffDays === 1) statusLabel = 'Due Tomorrow';
      else if (diffDays <= 7) statusLabel = 'Due This Week';

      return { ...s, daysUntil: diffDays, statusLabel };
    })
    .sort((a, b) => a.nextBillingDate.localeCompare(b.nextBillingDate));

  const dueSoon = upcomingItems.filter((u) => u.daysUntil <= 30);
  const totalUpcomingPaise = dueSoon.reduce((sum, u) => sum + u.amountPaise, 0);

  const trialEndingSoonCount = activeSubs.filter((s) => {
    if (!s.trialEndDate) return false;
    const diff = Math.round((parseYMD(s.trialEndDate).getTime() - todayMs) / 86400000);
    return diff >= 0 && diff <= 7;
  }).length;

  return {
    upcomingItems,
    totalUpcomingPaise,
    monthlyEquivalentPaise,
    annualEquivalentPaise,
    activeCount: activeSubs.length,
    trialEndingSoonCount,
  };
}
