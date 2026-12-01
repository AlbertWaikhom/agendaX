import {
  CategoryBudget,
  FinancialInsight,
  MonthlyBudget,
  SubscriptionItem,
  formatCurrencyINR,
} from '../types/finance';
import { ExpenseItem } from '../types';
import { ComparisonResult } from './financialComparisonService';
import { computeUpcomingPayments, getExpensePaise } from './financialAnalyticsService';

export function generateFinancialInsights(params: {
  periodTransactions: ExpenseItem[];
  allTransactions: ExpenseItem[];
  comparison: ComparisonResult;
  configuredBudget: MonthlyBudget | null;
  effectiveBudgetPaise: number;
  categoryAllocations: CategoryBudget[];
  subscriptions: SubscriptionItem[];
  remainingDaysInMonth: number;
  hideAmounts?: boolean;
}): FinancialInsight[] {
  const {
    periodTransactions,
    comparison,
    configuredBudget,
    effectiveBudgetPaise,
    categoryAllocations,
    subscriptions,
    remainingDaysInMonth,
    hideAmounts,
  } = params;

  const insights: FinancialInsight[] = [];
  const totalSpentPaise = periodTransactions
    .filter((t) => (t.type || 'expense') === 'expense')
    .reduce((s, t) => s + getExpensePaise(t), 0);

  // 1. Category MoM significant change
  const biggestShift = comparison.categoryComparisons.find(
    (c) => c.periodBPaise > 0 && c.diffPct !== null && Math.abs(c.diffPct) >= 8
  );
  if (biggestShift && biggestShift.diffPct !== null) {
    if (biggestShift.diffPct > 0) {
      insights.push({
        id: 'cat_increase',
        title: `${biggestShift.category} spend increased ${Math.round(biggestShift.diffPct)}%`,
        message: `You spent ${formatCurrencyINR(biggestShift.diffPaise, {
          isPaise: true,
          hidden: hideAmounts,
        })} more on ${biggestShift.category} compared with ${comparison.periodB.label}.`,
        tone: biggestShift.diffPct >= 25 ? 'danger' : 'warning',
        metric: `+${Math.round(biggestShift.diffPct)}%`,
      });
    } else {
      insights.push({
        id: 'cat_decrease',
        title: `${biggestShift.category} spend down ${Math.abs(Math.round(biggestShift.diffPct))}%`,
        message: `You saved ${formatCurrencyINR(Math.abs(biggestShift.diffPaise), {
          isPaise: true,
          hidden: hideAmounts,
        })} on ${biggestShift.category} vs ${comparison.periodB.label}.`,
        tone: 'positive',
        metric: `${Math.round(biggestShift.diffPct)}%`,
      });
    }
  }

  // 2. Category budget alerts / overspending
  if (categoryAllocations.length > 0) {
    const catSpendMap = new Map<string, number>();
    for (const tx of periodTransactions) {
      if ((tx.type || 'expense') !== 'expense') continue;
      catSpendMap.set(tx.category, (catSpendMap.get(tx.category) || 0) + getExpensePaise(tx));
    }

    for (const alloc of categoryAllocations) {
      if (alloc.limitPaise <= 0) continue;
      const spent = catSpendMap.get(alloc.category) || 0;
      const pct = Math.round((spent / alloc.limitPaise) * 100);
      if (spent > alloc.limitPaise) {
        insights.push({
          id: `cat_over_${alloc.category}`,
          title: `Exceeded ${alloc.category} budget`,
          message: `Spent ${formatCurrencyINR(spent, { isPaise: true, hidden: hideAmounts })} of your ${formatCurrencyINR(
            alloc.limitPaise,
            { isPaise: true, hidden: hideAmounts }
          )} limit (${pct}%).`,
          tone: 'danger',
          metric: `${pct}%`,
        });
        break;
      } else if (pct >= 75) {
        insights.push({
          id: `cat_warn_${alloc.category}`,
          title: `Used ${pct}% of ${alloc.category} limit`,
          message: `${formatCurrencyINR(alloc.limitPaise - spent, {
            isPaise: true,
            hidden: hideAmounts,
          })} remaining in ${alloc.category}.`,
          tone: 'warning',
          metric: `${pct}%`,
        });
        break;
      }
    }
  }

  // 3. Overall budget pace / daily allowance
  if (configuredBudget && effectiveBudgetPaise > 0) {
    const remainingPaise = effectiveBudgetPaise - totalSpentPaise;
    if (remainingPaise < 0) {
      insights.push({
        id: 'budget_exceeded',
        title: 'Monthly budget exceeded',
        message: `You are over your ${configuredBudget.name} target by ${formatCurrencyINR(
          Math.abs(remainingPaise),
          { isPaise: true, hidden: hideAmounts }
        )}.`,
        tone: 'danger',
      });
    } else if (remainingDaysInMonth > 0) {
      const dailyAllowance = Math.round(remainingPaise / remainingDaysInMonth);
      insights.push({
        id: 'daily_allowance',
        title: `Remaining daily allowance: ${formatCurrencyINR(dailyAllowance, {
          isPaise: true,
          hidden: hideAmounts,
        })}`,
        message: `${formatCurrencyINR(remainingPaise, {
          isPaise: true,
          hidden: hideAmounts,
        })} left across the remaining ${remainingDaysInMonth} days.`,
        tone: 'positive',
      });
    }
  }

  // 4. Upcoming subscriptions & renewals
  const subSummary = computeUpcomingPayments(subscriptions);
  const dueSoon = subSummary.upcomingItems.find((s) => s.daysUntil >= 0 && s.daysUntil <= 7);
  if (dueSoon) {
    const duePhrase =
      dueSoon.daysUntil === 0
        ? 'today'
        : dueSoon.daysUntil === 1
        ? 'tomorrow'
        : `in ${dueSoon.daysUntil} days`;
    insights.push({
      id: `sub_due_${dueSoon.id}`,
      title: `${dueSoon.name} due ${duePhrase}`,
      message: `${formatCurrencyINR(dueSoon.amountPaise, {
        isPaise: true,
        hidden: hideAmounts,
      })} scheduled for ${dueSoon.nextBillingDate}.`,
      tone: 'warning',
      metric: dueSoon.statusLabel,
    });
  }

  if (subSummary.activeCount > 0 && subSummary.annualEquivalentPaise > 0) {
    insights.push({
      id: 'annual_subs_cost',
      title: `Annual recurring estimate: ${formatCurrencyINR(subSummary.annualEquivalentPaise, {
        isPaise: true,
        hidden: hideAmounts,
      })}`,
      message: `Across ${subSummary.activeCount} active subscriptions & recurring bills (${formatCurrencyINR(
        subSummary.monthlyEquivalentPaise,
        { isPaise: true, hidden: hideAmounts }
      )}/mo equivalent).`,
      tone: 'info',
    });
  }

  // 5. Spending lower than previous period
  if (
    comparison.periodB.expensePaise > 0 &&
    comparison.expenseDiffPct !== null &&
    comparison.expenseDiffPct < -3
  ) {
    insights.push({
      id: 'lower_spending_pace',
      title: `Spending is ${Math.abs(Math.round(comparison.expenseDiffPct))}% lower`,
      message: `Down by ${formatCurrencyINR(Math.abs(comparison.expenseDiffPaise), {
        isPaise: true,
        hidden: hideAmounts,
      })} compared to ${comparison.periodB.label}.`,
      tone: 'positive',
    });
  }

  return insights.slice(0, 5);
}
