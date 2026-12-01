import {
  ComparisonConfig,
  MonthlyBudget,
} from '../types/finance';
import { ExpenseItem } from '../types';
import {
  daysBetweenInclusive,
  formatYMD,
  getExpensePaise,
  parseYMD,
} from './financialAnalyticsService';
import { EXPENSE_CATEGORY_COLORS } from './expenseService';

export interface PeriodStats {
  label: string;
  startDate: string;
  endDate: string;
  expensePaise: number;
  incomePaise: number;
  netCashFlowPaise: number;
  avgDailyExpensePaise: number;
  daysCount: number;
  topCategory: { category: string; totalPaise: number } | null;
  budgetPaise: number;
  budgetUtilizationPct: number | null;
}

export interface CategoryComparisonRow {
  category: string;
  color: string;
  periodAPaise: number;
  periodBPaise: number;
  diffPaise: number;
  diffPct: number | null;
}

export interface ComparisonResult {
  periodA: PeriodStats; // Current / primary selected period
  periodB: PeriodStats; // Baseline / previous period
  expenseDiffPaise: number;
  expenseDiffPct: number | null; // null if periodB had 0 spend
  incomeDiffPaise: number;
  incomeDiffPct: number | null;
  netCashFlowDiffPaise: number;
  budgetUtilDiffPct: number | null;
  categoryComparisons: CategoryComparisonRow[];
  matchedDaysApplied: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function makeMonthBounds(year: number, month: number, maxDay?: number) {
  const lastDay = new Date(year, month, 0).getDate();
  const cappedDay = maxDay ? Math.min(lastDay, maxDay) : lastDay;
  const labelBase = new Date(year, month - 1, 1).toLocaleString('default', {
    month: 'short',
    year: 'numeric',
  });
  return {
    startDate: `${year}-${pad2(month)}-01`,
    endDate: `${year}-${pad2(month)}-${pad2(cappedDay)}`,
    label: maxDay && maxDay < lastDay ? `${labelBase} (Days 1–${cappedDay})` : labelBase,
  };
}

function computeStatsForWindow(
  transactions: ExpenseItem[],
  budgets: MonthlyBudget[],
  startDate: string,
  endDate: string,
  label: string,
  budgetYearMonth?: { year: number; month: number | 'ALL' }
): PeriodStats {
  const inRange = transactions.filter((t) => t.date >= startDate && t.date <= endDate);
  let expensePaise = 0;
  let incomePaise = 0;
  const catMap = new Map<string, number>();

  for (const tx of inRange) {
    const amt = getExpensePaise(tx);
    const kind = tx.type || 'expense';
    if (kind === 'income') {
      incomePaise += amt;
    } else if (kind === 'expense') {
      expensePaise += amt;
      const cat = tx.category || 'Others';
      catMap.set(cat, (catMap.get(cat) || 0) + amt);
    }
  }

  let topCategory: { category: string; totalPaise: number } | null = null;
  catMap.forEach((totalPaise, category) => {
    if (!topCategory || totalPaise > topCategory.totalPaise) {
      topCategory = { category, totalPaise };
    }
  });

  const daysCount = daysBetweenInclusive(startDate, endDate);
  const avgDailyExpensePaise = Math.round(expensePaise / daysCount);

  let budgetPaise = 0;
  if (budgetYearMonth) {
    if (budgetYearMonth.month === 'ALL') {
      budgetPaise = budgets
        .filter((b) => b.year === budgetYearMonth.year)
        .reduce((s, b) => s + b.totalPaise, 0);
    } else {
      const b = budgets.find(
        (x) => x.year === budgetYearMonth.year && x.month === budgetYearMonth.month
      );
      budgetPaise = b?.totalPaise || 0;
    }
  }

  const budgetUtilizationPct =
    budgetPaise > 0 ? Math.round((expensePaise / budgetPaise) * 1000) / 10 : null;

  return {
    label,
    startDate,
    endDate,
    expensePaise,
    incomePaise,
    netCashFlowPaise: incomePaise - expensePaise,
    avgDailyExpensePaise,
    daysCount,
    topCategory,
    budgetPaise,
    budgetUtilizationPct,
  };
}

export function compareFinancialPeriods(
  transactions: ExpenseItem[],
  budgets: MonthlyBudget[],
  config: ComparisonConfig,
  activeYear: number,
  activeMonth: number | 'ALL'
): ComparisonResult {
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;

  let rangeA = makeMonthBounds(curY, curM);
  let rangeB = makeMonthBounds(
    curM === 1 ? curY - 1 : curY,
    curM === 1 ? 12 : curM - 1
  );
  let ymA: { year: number; month: number | 'ALL' } | undefined = { year: curY, month: curM };
  let ymB: { year: number; month: number | 'ALL' } | undefined = {
    year: curM === 1 ? curY - 1 : curY,
    month: curM === 1 ? 12 : curM - 1,
  };
  let matchedDaysApplied = false;

  if (config.preset === 'this_month_vs_last_month') {
    const capDay = config.matchingDaysOnly ? now.getDate() : undefined;
    matchedDaysApplied = Boolean(capDay);
    rangeA = makeMonthBounds(curY, curM, capDay);
    const prevDate = new Date(curY, curM - 2, 1);
    rangeB = makeMonthBounds(prevDate.getFullYear(), prevDate.getMonth() + 1, capDay);
    ymA = { year: curY, month: curM };
    ymB = { year: prevDate.getFullYear(), month: prevDate.getMonth() + 1 };
  } else if (config.preset === 'selected_month_vs_previous') {
    const m = activeMonth === 'ALL' ? curM : activeMonth;
    const isOngoingCurrent = activeYear === curY && m === curM;
    const capDay = config.matchingDaysOnly && isOngoingCurrent ? now.getDate() : undefined;
    matchedDaysApplied = Boolean(capDay);
    rangeA = makeMonthBounds(activeYear, m, capDay);
    const prevDate = new Date(activeYear, m - 2, 1);
    rangeB = makeMonthBounds(prevDate.getFullYear(), prevDate.getMonth() + 1, capDay);
    ymA = { year: activeYear, month: m };
    ymB = { year: prevDate.getFullYear(), month: prevDate.getMonth() + 1 };
  } else if (config.preset === 'custom_months') {
    const ay = config.periodAYear || activeYear;
    const am = config.periodAMonth || (activeMonth === 'ALL' ? curM : activeMonth);
    const by = config.periodBYear || (am === 1 ? ay - 1 : ay);
    const bm = config.periodBMonth || (am === 1 ? 12 : am - 1);
    const isOngoingCurrent = ay === curY && am === curM;
    const capDay = config.matchingDaysOnly && isOngoingCurrent ? now.getDate() : undefined;
    matchedDaysApplied = Boolean(capDay);
    rangeA = makeMonthBounds(ay, am, capDay);
    rangeB = makeMonthBounds(by, bm, capDay);
    ymA = { year: ay, month: am };
    ymB = { year: by, month: bm };
  } else if (config.preset === 'this_year_vs_last_year') {
    const targetY = activeYear || curY;
    const capDate =
      config.matchingDaysOnly && targetY === curY
        ? `${curY}-${pad2(curM)}-${pad2(now.getDate())}`
        : `${targetY}-12-31`;
    const prevCapDate =
      config.matchingDaysOnly && targetY === curY
        ? `${targetY - 1}-${pad2(curM)}-${pad2(now.getDate())}`
        : `${targetY - 1}-12-31`;
    matchedDaysApplied = config.matchingDaysOnly && targetY === curY;
    rangeA = {
      startDate: `${targetY}-01-01`,
      endDate: capDate,
      label: `Year ${targetY}`,
    };
    rangeB = {
      startDate: `${targetY - 1}-01-01`,
      endDate: prevCapDate,
      label: `Year ${targetY - 1}`,
    };
    ymA = { year: targetY, month: 'ALL' };
    ymB = { year: targetY - 1, month: 'ALL' };
  } else if (config.preset === 'this_week_vs_last_week') {
    const dow = now.getDay();
    const sA = new Date(curY, curM - 1, now.getDate() - dow);
    const eA = new Date(sA.getFullYear(), sA.getMonth(), sA.getDate() + 6);
    const sB = new Date(sA.getFullYear(), sA.getMonth(), sA.getDate() - 7);
    const eB = new Date(sA.getFullYear(), sA.getMonth(), sA.getDate() - 1);
    rangeA = { startDate: formatYMD(sA), endDate: formatYMD(eA), label: 'This Week' };
    rangeB = { startDate: formatYMD(sB), endDate: formatYMD(eB), label: 'Last Week' };
    ymA = undefined;
    ymB = undefined;
  } else if (config.preset === 'custom_ranges') {
    const todayStr = formatYMD(now);
    const sA = config.periodAStart || `${curY}-${pad2(curM)}-01`;
    const eA = config.periodAEnd || todayStr;
    const sB = config.periodBStart || sA;
    const eB = config.periodBEnd || eA;
    rangeA = { startDate: sA, endDate: eA, label: `${sA} → ${eA}` };
    rangeB = { startDate: sB, endDate: eB, label: `${sB} → ${eB}` };
    ymA = undefined;
    ymB = undefined;
  }

  const periodA = computeStatsForWindow(
    transactions,
    budgets,
    rangeA.startDate,
    rangeA.endDate,
    rangeA.label,
    ymA
  );
  const periodB = computeStatsForWindow(
    transactions,
    budgets,
    rangeB.startDate,
    rangeB.endDate,
    rangeB.label,
    ymB
  );

  const calcPct = (curr: number, prev: number): number | null => {
    if (prev <= 0) return null;
    return Math.round(((curr - prev) / prev) * 1000) / 10;
  };

  // Category-by-category comparisons
  const catAMap = new Map<string, number>();
  const catBMap = new Map<string, number>();
  for (const tx of transactions) {
    if ((tx.type || 'expense') !== 'expense') continue;
    const cat = tx.category || 'Others';
    const paise = getExpensePaise(tx);
    if (tx.date >= rangeA.startDate && tx.date <= rangeA.endDate) {
      catAMap.set(cat, (catAMap.get(cat) || 0) + paise);
    }
    if (tx.date >= rangeB.startDate && tx.date <= rangeB.endDate) {
      catBMap.set(cat, (catBMap.get(cat) || 0) + paise);
    }
  }

  const allCats = new Set<string>([...catAMap.keys(), ...catBMap.keys()]);
  const categoryComparisons: CategoryComparisonRow[] = Array.from(allCats)
    .map((category) => {
      const periodAPaise = catAMap.get(category) || 0;
      const periodBPaise = catBMap.get(category) || 0;
      const diffPaise = periodAPaise - periodBPaise;
      return {
        category,
        color: EXPENSE_CATEGORY_COLORS[category] || '#635BDB',
        periodAPaise,
        periodBPaise,
        diffPaise,
        diffPct: calcPct(periodAPaise, periodBPaise),
      };
    })
    .sort((a, b) => Math.max(b.periodAPaise, b.periodBPaise) - Math.max(a.periodAPaise, a.periodBPaise));

  const budgetUtilDiffPct =
    periodA.budgetUtilizationPct !== null && periodB.budgetUtilizationPct !== null
      ? Math.round((periodA.budgetUtilizationPct - periodB.budgetUtilizationPct) * 10) / 10
      : null;

  return {
    periodA,
    periodB,
    expenseDiffPaise: periodA.expensePaise - periodB.expensePaise,
    expenseDiffPct: calcPct(periodA.expensePaise, periodB.expensePaise),
    incomeDiffPaise: periodA.incomePaise - periodB.incomePaise,
    incomeDiffPct: calcPct(periodA.incomePaise, periodB.incomePaise),
    netCashFlowDiffPaise: periodA.netCashFlowPaise - periodB.netCashFlowPaise,
    budgetUtilDiffPct,
    categoryComparisons,
    matchedDaysApplied,
  };
}
