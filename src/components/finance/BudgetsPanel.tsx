import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pencil, Plus, Sliders } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  CategoryBudget,
  MonthlyBudget,
  formatCurrencyINR,
} from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { EXPENSE_CATEGORY_COLORS } from '../../services/expenseService';
import { getExpensePaise } from '../../services/financialAnalyticsService';

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface BudgetsPanelProps {
  year: number;
  selectedMonth: number;
  budgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  transactions: ExpenseItem[];
  hideAmounts: boolean;
  onSelectMonthToEdit: (year: number, month: number) => void;
}

export const BudgetsPanel: React.FC<BudgetsPanelProps> = ({
  year,
  selectedMonth,
  budgets,
  categoryBudgets,
  transactions,
  hideAmounts,
  onSelectMonthToEdit,
}) => {
  const { semantic, isDark } = useTheme();

  const yearTotalBudgetPaise = useMemo(
    () => budgets.filter((b) => b.year === year).reduce((s, b) => s + b.totalPaise, 0),
    [budgets, year]
  );

  const yearTotalSpentPaise = useMemo(() => {
    const prefix = `${year}-`;
    return transactions
      .filter((t) => t.date.startsWith(prefix) && (t.type || 'expense') === 'expense')
      .reduce((s, t) => s + getExpensePaise(t), 0);
  }, [transactions, year]);

  const activeBudget = useMemo(
    () => budgets.find((b) => b.year === year && b.month === selectedMonth) || null,
    [budgets, selectedMonth, year]
  );

  const activeCategoryLimits = useMemo(() => {
    if (!activeBudget) return [];
    return categoryBudgets.filter((cb) => cb.budgetId === activeBudget.id);
  }, [activeBudget, categoryBudgets]);

  const activeMonthCatSpend = useMemo(() => {
    const ym = `${year}-${String(selectedMonth).padStart(2, '0')}`;
    const map = new Map<string, number>();
    transactions.forEach((t) => {
      if (t.date.startsWith(ym) && (t.type || 'expense') === 'expense') {
        map.set(t.category, (map.get(t.category) || 0) + getExpensePaise(t));
      }
    });
    return map;
  }, [selectedMonth, transactions, year]);

  return (
    <View style={styles.wrap}>
      {/* Annual Rollup Banner */}
      <View
        style={[
          styles.annualCard,
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.annualTitle, { color: semantic.textPrimary }]}>
            {year} Monthly Budgets ({budgets.filter((b) => b.year === year).length}/12 Configured)
          </Text>
          <Text style={[styles.annualSub, { color: semantic.textSecondary }]}>
            Annual Target:{' '}
            {formatCurrencyINR(yearTotalBudgetPaise, { isPaise: true, hidden: hideAmounts })} •
            Spent in {year}:{' '}
            {formatCurrencyINR(yearTotalSpentPaise, { isPaise: true, hidden: hideAmounts })}
          </Text>
        </View>
        <Pressable
          onPress={() => onSelectMonthToEdit(year, selectedMonth)}
          style={[styles.editBtn, { backgroundColor: semantic.primary }]}
        >
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.editBtnText}>Configure Month</Text>
        </Pressable>
      </View>

      {/* 12 Independent Monthly Cards */}
      <View style={styles.monthsGrid}>
        {MONTH_LABELS.map((mName, idx) => {
          const mNum = idx + 1;
          const b = budgets.find((x) => x.year === year && x.month === mNum);
          const ym = `${year}-${String(mNum).padStart(2, '0')}`;
          const spentPaise = transactions
            .filter((t) => t.date.startsWith(ym) && (t.type || 'expense') === 'expense')
            .reduce((s, t) => s + getExpensePaise(t), 0);
          const pct = b && b.totalPaise > 0 ? Math.round((spentPaise / b.totalPaise) * 100) : 0;
          const barColor =
            pct >= 100
              ? semantic.danger
              : pct >= 75
              ? semantic.warning
              : semantic.expenseAccent;
          const isSelected = mNum === selectedMonth;

          return (
            <Pressable
              key={mName}
              onPress={() => onSelectMonthToEdit(year, mNum)}
              style={[
                styles.monthCard,
                {
                  backgroundColor: semantic.surface,
                  borderColor: isSelected ? semantic.primary : semantic.border,
                  borderWidth: isSelected ? 1.5 : 1,
                },
                !isDark && ThemeShadows.sm,
              ]}
            >
              <View style={styles.mCardTop}>
                <Text style={[styles.mTitle, { color: semantic.textPrimary }]}>
                  {mName} {year}
                </Text>
                <Pencil size={13} color={semantic.primary} />
              </View>

              {b ? (
                <>
                  <Text style={[styles.mBudgetVal, { color: semantic.textPrimary }]}>
                    {formatCurrencyINR(b.totalPaise, { isPaise: true, hidden: hideAmounts })}
                  </Text>
                  <View style={[styles.track, { backgroundColor: semantic.surfaceSecondary }]}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${Math.min(100, pct)}%`, backgroundColor: barColor },
                      ]}
                    />
                  </View>
                  <Text style={[styles.mMeta, { color: semantic.textSecondary }]}>
                    Spent {formatCurrencyINR(spentPaise, { isPaise: true, hidden: hideAmounts })} ({pct}%)
                  </Text>
                </>
              ) : (
                <Text style={[styles.mEmpty, { color: semantic.textMuted }]}>
                  Tap to set {mName} budget
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Category Budgets for Selected Month */}
      <View
        style={[
          styles.catsCard,
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={styles.catsHead}>
          <View>
            <Text style={[styles.catsTitle, { color: semantic.textPrimary }]}>
              Category Limits ({MONTH_LABELS[selectedMonth - 1]} {year})
            </Text>
            <Text style={[styles.catsSub, { color: semantic.textSecondary }]}>
              Allocated caps & threshold alerts per category
            </Text>
          </View>
          <Pressable
            onPress={() => onSelectMonthToEdit(year, selectedMonth)}
            style={[styles.editCatBtn, { backgroundColor: semantic.taskPastel }]}
          >
            <Sliders size={13} color={semantic.primary} />
            <Text style={[styles.editCatTxt, { color: semantic.primary }]}>Edit Limits</Text>
          </Pressable>
        </View>

        {activeCategoryLimits.length === 0 ? (
          <Text style={[styles.mEmpty, { color: semantic.textMuted }]}>
            No category limits configured for {MONTH_LABELS[selectedMonth - 1]} {year}. Tap Edit Limits to allocate budget caps.
          </Text>
        ) : (
          <View style={styles.catsList}>
            {activeCategoryLimits.map((cb) => {
              const spent = activeMonthCatSpend.get(cb.category) || 0;
              const remaining = cb.limitPaise - spent;
              const pct = cb.limitPaise > 0 ? Math.round((spent / cb.limitPaise) * 100) : 0;
              const statusColor =
                pct >= 100
                  ? semantic.danger
                  : pct >= 75
                  ? semantic.warning
                  : semantic.expenseAccent;
              const catDotColor = EXPENSE_CATEGORY_COLORS[cb.category] || semantic.primary;

              return (
                <View
                  key={cb.id}
                  style={[
                    styles.catItem,
                    { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                  ]}
                >
                  <View style={styles.catItemTop}>
                    <View style={styles.catNameWrap}>
                      <View style={[styles.dot, { backgroundColor: catDotColor }]} />
                      <Text style={[styles.catName, { color: semantic.textPrimary }]}>
                        {cb.category}
                      </Text>
                    </View>
                    <Text style={[styles.catPct, { color: statusColor }]}>{pct}% used</Text>
                  </View>

                  <View style={[styles.track, { backgroundColor: semantic.surface }]}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${Math.min(100, pct)}%`, backgroundColor: statusColor },
                      ]}
                    />
                  </View>

                  <View style={styles.catNumsRow}>
                    <Text style={[styles.catMeta, { color: semantic.textSecondary }]}>
                      Spent: {formatCurrencyINR(spent, { isPaise: true, hidden: hideAmounts })} / Limit:{' '}
                      {formatCurrencyINR(cb.limitPaise, { isPaise: true, hidden: hideAmounts })}
                    </Text>
                    <Text
                      style={[
                        styles.catMetaBold,
                        { color: remaining >= 0 ? semantic.expenseAccent : semantic.danger },
                      ]}
                    >
                      {remaining >= 0
                        ? `${formatCurrencyINR(remaining, { isPaise: true, hidden: hideAmounts })} left`
                        : `${formatCurrencyINR(Math.abs(remaining), {
                            isPaise: true,
                            hidden: hideAmounts,
                          })} over`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  annualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  annualTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 16 },
  annualSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12.5, marginTop: 2 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  editBtnText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5, color: '#FFFFFF' },
  monthsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  monthCard: {
    width: '23.8%',
    minWidth: 155,
    flexGrow: 1,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  mCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13 },
  mBudgetVal: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 16 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  mMeta: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11 },
  mEmpty: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12 },
  catsCard: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  catsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  catsTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 15.5 },
  catsSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12 },
  editCatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: 9,
  },
  editCatTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12 },
  catsList: { gap: 10 },
  catItem: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 7 },
  catItemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catNameWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  catName: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
  catPct: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12 },
  catNumsRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  catMeta: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11.5 },
  catMetaBold: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11.5 },
});
