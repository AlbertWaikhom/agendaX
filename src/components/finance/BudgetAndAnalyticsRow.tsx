import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline, Rect } from 'react-native-svg';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  CreditCard,
  Pencil,
  PieChart,
  Plus,
  Sliders,
  TrendingUp,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { MonthlyBudget, formatCurrencyINR, fromPaise } from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import {
  ResolvedDateRange,
  computeBreakdownByCategory,
  computePaymentMethodBreakdown,
  computeSpendingSeries,
} from '../../services/financialAnalyticsService';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface BudgetAndAnalyticsRowProps {
  periodLabel: string;
  range: ResolvedDateRange;
  budget: MonthlyBudget | null;
  effectiveBudgetPaise: number;
  rolloverBonusPaise: number;
  isBudgetConfigured: boolean;
  totalExpensePaise: number;
  allTransactions: ExpenseItem[];
  periodTransactions: ExpenseItem[];
  selectedCategoryFilter: string;
  hideAmounts: boolean;
  isMobile: boolean;
  isTabletPortrait?: boolean;
  onSelectCategoryFilter: (cat: string) => void;
  onEditBudget: () => void;
  onOpenCategoryLimits: () => void;
  onCopyPreviousBudget?: () => void;
}

export const BudgetAndAnalyticsRow: React.FC<BudgetAndAnalyticsRowProps> = ({
  periodLabel,
  range,
  budget,
  effectiveBudgetPaise,
  rolloverBonusPaise,
  isBudgetConfigured,
  totalExpensePaise,
  allTransactions,
  periodTransactions,
  selectedCategoryFilter,
  hideAmounts,
  isMobile,
  isTabletPortrait,
  onSelectCategoryFilter,
  onEditBudget,
  onOpenCategoryLimits,
  onCopyPreviousBudget,
}) => {
  const { semantic, isDark } = useTheme();
  const [analyticsTab, setAnalyticsTab] = useState<'trend' | 'categories' | 'cashflow' | 'methods'>(
    'trend'
  );
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly' | 'annual'>(
    'monthly'
  );
  const [selectedPointKey, setSelectedPointKey] = useState<string | null>(null);

  // Animated circular progress ring
  const utilization =
    effectiveBudgetPaise > 0
      ? Math.min(1, Math.max(0, totalExpensePaise / effectiveBudgetPaise))
      : 0;
  const utilizationPct =
    effectiveBudgetPaise > 0
      ? Math.round((totalExpensePaise / effectiveBudgetPaise) * 1000) / 10
      : 0;

  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: utilization,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progressAnim, utilization]);

  const ringSize = 128;
  const strokeWidth = 12;
  const r = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const ringColor =
    utilizationPct >= 100
      ? semantic.danger
      : utilizationPct >= 75
      ? semantic.warning
      : semantic.expenseAccent;

  const remainingPaise = effectiveBudgetPaise - totalExpensePaise;
  const dailyAvgPaise = Math.round(totalExpensePaise / Math.max(1, range.daysCount));
  const suggestedDailyAllowancePaise =
    range.remainingDaysInMonth > 0 && remainingPaise > 0
      ? Math.round(remainingPaise / range.remainingDaysInMonth)
      : 0;

  const categoryBreakdown = useMemo(
    () => computeBreakdownByCategory(periodTransactions, 'expense'),
    [periodTransactions]
  );

  const methodBreakdown = useMemo(
    () => computePaymentMethodBreakdown(periodTransactions),
    [periodTransactions]
  );

  const trendSeries = useMemo(
    () => computeSpendingSeries(allTransactions, range, granularity),
    [allTransactions, granularity, range]
  );

  const cashFlowSeries = useMemo(
    () => computeSpendingSeries(allTransactions, range, 'monthly'),
    [allTransactions, range]
  );

  const maxTrendVal = Math.max(
    1,
    ...trendSeries.map((p) => Math.max(p.expensePaise, p.incomePaise))
  );
  const selectedPoint =
    trendSeries.find((p) => p.key === selectedPointKey) || trendSeries[trendSeries.length - 1];

  // Donut arcs calculation
  const donutSize = 132;
  const donutStroke = 20;
  const donutR = (donutSize - donutStroke) / 2;
  const donutC = 2 * Math.PI * donutR;

  const donutSlices = useMemo(() => {
    const total = categoryBreakdown.reduce((s, c) => s + c.totalPaise, 0);
    if (total === 0) return [];
    let offset = 0;
    return categoryBreakdown.slice(0, 7).map((c) => {
      const len = (c.totalPaise / total) * donutC;
      const slice = { ...c, dashArray: `${Math.max(2, len - 2)} ${donutC}`, dashOffset: -offset };
      offset += len;
      return slice;
    });
  }, [categoryBreakdown, donutC]);

  const twoColMain = !isMobile && !isTabletPortrait;

  return (
    <View style={[styles.outerRow, !twoColMain && styles.outerStack]}>
      {/* LEFT: Budget Overview Card */}
      <View
        style={[
          styles.budgetCard,
          twoColMain && { flex: 1 },
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.md,
        ]}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
            Budget Overview ({periodLabel})
          </Text>
          {isBudgetConfigured && rolloverBonusPaise > 0 && (
            <View style={[styles.rolloverPill, { backgroundColor: semantic.successBg }]}>
              <Text style={[styles.rolloverText, { color: semantic.success }]}>
                +{formatCurrencyINR(rolloverBonusPaise, { isPaise: true, hidden: hideAmounts })} rollover
              </Text>
            </View>
          )}
        </View>

        {!isBudgetConfigured ? (
          <View style={[styles.setupState, { backgroundColor: semantic.surfaceSecondary }]}>
            <View style={[styles.setupIcon, { backgroundColor: semantic.taskPastel }]}>
              <PieChart size={22} color={semantic.primary} />
            </View>
            <Text style={[styles.setupTitle, { color: semantic.textPrimary }]}>
              No budget set for {periodLabel}
            </Text>
            <Text style={[styles.setupSub, { color: semantic.textSecondary }]}>
              Each month can have an independent spending target and category allocations.
            </Text>
            <View style={styles.setupBtns}>
              <Pressable
                onPress={onEditBudget}
                style={[styles.primaryMiniBtn, { backgroundColor: semantic.primary }]}
              >
                <Plus size={14} color="#FFFFFF" />
                <Text style={styles.primaryMiniText}>Set Monthly Budget</Text>
              </Pressable>
              {onCopyPreviousBudget && (
                <Pressable
                  onPress={onCopyPreviousBudget}
                  style={[
                    styles.secondaryMiniBtn,
                    { backgroundColor: semantic.surface, borderColor: semantic.border },
                  ]}
                >
                  <Copy size={13} color={semantic.textPrimary} />
                  <Text style={[styles.secondaryMiniText, { color: semantic.textPrimary }]}>
                    Copy Last Month
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.budgetMain, isMobile && styles.budgetMainMobile]}>
              <View style={styles.ringWrap}>
                <Svg width={ringSize} height={ringSize}>
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={r}
                    stroke={semantic.surfaceMuted}
                    strokeWidth={strokeWidth}
                    fill="none"
                  />
                  <AnimatedCircle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={r}
                    stroke={ringColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={strokeDashoffset}
                    fill="none"
                    transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  />
                </Svg>
                <View style={styles.ringCenter}>
                  <Text style={[styles.ringPct, { color: semantic.textPrimary }]}>
                    {utilizationPct}%
                  </Text>
                  <Text style={[styles.ringSub, { color: semantic.textSecondary }]}>Used</Text>
                </View>
              </View>

              <View style={styles.budgetRowsCol}>
                <View style={styles.kvRow}>
                  <Text style={[styles.kLabel, { color: semantic.textSecondary }]}>
                    {budget?.name || 'Budget Target'}
                  </Text>
                  <Text style={[styles.vVal, { color: semantic.textPrimary }]}>
                    {formatCurrencyINR(effectiveBudgetPaise, { isPaise: true, hidden: hideAmounts })}
                  </Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={[styles.kLabel, { color: semantic.textSecondary }]}>Spent So Far</Text>
                  <Text style={[styles.vVal, { color: semantic.danger }]}>
                    {formatCurrencyINR(totalExpensePaise, { isPaise: true, hidden: hideAmounts })}
                  </Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={[styles.kLabel, { color: semantic.textSecondary }]}>
                    {remainingPaise >= 0 ? 'Remaining' : 'Overspent'}
                  </Text>
                  <Text
                    style={[
                      styles.vVal,
                      { color: remainingPaise >= 0 ? semantic.expenseAccent : semantic.danger },
                    ]}
                  >
                    {formatCurrencyINR(Math.abs(remainingPaise), {
                      isPaise: true,
                      hidden: hideAmounts,
                    })}
                  </Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={[styles.kLabel, { color: semantic.textSecondary }]}>Daily Avg</Text>
                  <Text style={[styles.vVal, { color: semantic.textPrimary }]}>
                    {formatCurrencyINR(dailyAvgPaise, { isPaise: true, hidden: hideAmounts })}/d
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBanner,
                    {
                      backgroundColor:
                        utilizationPct >= 100
                          ? semantic.dangerBg
                          : utilizationPct >= 75
                          ? semantic.warningBg
                          : semantic.successBg,
                    },
                  ]}
                >
                  {utilizationPct >= 100 ? (
                    <AlertTriangle size={14} color={semantic.danger} />
                  ) : (
                    <CheckCircle2
                      size={14}
                      color={utilizationPct >= 75 ? semantic.warningText : semantic.success}
                    />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.statusTitle,
                        {
                          color:
                            utilizationPct >= 100
                              ? semantic.danger
                              : utilizationPct >= 75
                              ? semantic.warningText
                              : semantic.successText,
                        },
                      ]}
                    >
                      {utilizationPct >= 100
                        ? 'Over Budget'
                        : utilizationPct >= 75
                        ? 'Approaching Limit'
                        : 'On track'}
                    </Text>
                    <Text style={[styles.statusSub, { color: semantic.textSecondary }]}>
                      {range.remainingDaysInMonth > 0 && remainingPaise > 0
                        ? `${range.remainingDaysInMonth}d left • ${formatCurrencyINR(
                            suggestedDailyAllowancePaise,
                            { isPaise: true, hidden: hideAmounts }
                          )}/day safe pace`
                        : `You've used ${utilizationPct}% of your budget.`}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.budgetFooterBtns}>
              <Pressable
                onPress={onEditBudget}
                style={[styles.primaryMiniBtn, { flex: 1, backgroundColor: semantic.primary }]}
              >
                <Pencil size={13} color="#FFFFFF" />
                <Text style={styles.primaryMiniText}>Edit Budget</Text>
              </Pressable>
              <Pressable
                onPress={onOpenCategoryLimits}
                style={[
                  styles.secondaryMiniBtn,
                  {
                    flex: 1.2,
                    backgroundColor: semantic.surfaceSecondary,
                    borderColor: semantic.border,
                  },
                ]}
              >
                <Sliders size={13} color={semantic.textPrimary} />
                <Text style={[styles.secondaryMiniText, { color: semantic.textPrimary }]}>
                  Set Category Limits
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </View>

      {/* RIGHT: Spending Analytics Card */}
      <View
        style={[
          styles.analyticsCard,
          twoColMain && { flex: 1.55 },
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.md,
        ]}
      >
        <View style={styles.analyticsHeader}>
          <Text style={[styles.cardTitle, { color: semantic.textPrimary }]}>
            Spending Analytics
          </Text>

          <View
            style={[
              styles.tabGroup,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            {(
              [
                { id: 'trend', label: 'Trend' },
                { id: 'categories', label: 'Categories' },
                { id: 'cashflow', label: 'Cash Flow' },
                { id: 'methods', label: 'Methods' },
              ] as const
            ).map((t) => {
              const active = analyticsTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setAnalyticsTab(t.id)}
                  style={[
                    styles.tabBtn,
                    active && { backgroundColor: semantic.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabBtnText,
                      { color: active ? '#FFFFFF' : semantic.textSecondary },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {analyticsTab === 'trend' && (
          <View style={[styles.trendSplit, isMobile && styles.trendSplitMobile]}>
            {/* Mini Line + Bar Chart */}
            <View style={{ flex: 1.15, minWidth: 0, gap: 10 }}>
              <View style={styles.trendTopRow}>
                <Text style={[styles.subSectionTitle, { color: semantic.textPrimary }]}>
                  Spending Trend
                </Text>
                <View style={styles.granularityRow}>
                  {(['daily', 'weekly', 'monthly', 'annual'] as const).map((g) => {
                    const active = granularity === g;
                    return (
                      <Pressable
                        key={g}
                        onPress={() => setGranularity(g)}
                        style={[
                          styles.granPill,
                          {
                            backgroundColor: active
                              ? semantic.taskPastel
                              : semantic.surfaceSecondary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.granText,
                            { color: active ? semantic.primary : semantic.textMuted },
                          ]}
                        >
                          {g[0].toUpperCase() + g.slice(1)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {selectedPoint && (
                <View style={[styles.tooltipBar, { backgroundColor: semantic.surfaceSecondary }]}>
                  <Text style={[styles.tooltipLabel, { color: semantic.textSecondary }]}>
                    {selectedPoint.label}:
                  </Text>
                  <Text style={[styles.tooltipVal, { color: semantic.primary }]}>
                    Spend {formatCurrencyINR(selectedPoint.expensePaise, { isPaise: true, hidden: hideAmounts })}
                  </Text>
                  {selectedPoint.incomePaise > 0 && (
                    <Text style={[styles.tooltipVal, { color: semantic.expenseAccent }]}>
                      • Income {formatCurrencyINR(selectedPoint.incomePaise, { isPaise: true, hidden: hideAmounts })}
                    </Text>
                  )}
                </View>
              )}

              <View style={styles.chartBox}>
                <View style={styles.barsRow}>
                  {trendSeries.slice(-8).map((pt) => {
                    const hPct =
                      pt.expensePaise > 0
                        ? Math.max(10, Math.round((pt.expensePaise / maxTrendVal) * 100))
                        : 4;
                    const isSel = selectedPoint?.key === pt.key;
                    return (
                      <Pressable
                        key={pt.key}
                        onPress={() => setSelectedPointKey(pt.key)}
                        style={styles.barCol}
                      >
                        <View
                          style={[
                            styles.barTrack,
                            { backgroundColor: semantic.surfaceSecondary },
                          ]}
                        >
                          <View
                            style={[
                              styles.barFill,
                              {
                                height: `${hPct}%`,
                                backgroundColor: isSel
                                  ? semantic.primary
                                  : `${semantic.primary}75`,
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.barLbl,
                            {
                              color: isSel ? semantic.primary : semantic.textMuted,
                              fontFamily: isSel
                                ? ThemeTypography.fonts.displayBold
                                : ThemeTypography.fonts.bodyRegular,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {pt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Side-by-side Category Donut */}
            <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
              <View style={styles.trendTopRow}>
                <Text style={[styles.subSectionTitle, { color: semantic.textPrimary }]}>
                  Category Breakdown
                </Text>
                {selectedCategoryFilter !== 'All' && (
                  <Pressable onPress={() => onSelectCategoryFilter('All')}>
                    <Text style={[styles.clearSliceText, { color: semantic.primary }]}>
                      Reset ({selectedCategoryFilter})
                    </Text>
                  </Pressable>
                )}
              </View>

              {categoryBreakdown.length === 0 ? (
                <View style={[styles.emptyMini, { backgroundColor: semantic.surfaceSecondary }]}>
                  <Text style={[styles.emptyMiniText, { color: semantic.textMuted }]}>
                    No expenses recorded for this period yet
                  </Text>
                </View>
              ) : (
                <View style={styles.donutSplit}>
                  <View style={styles.donutWrap}>
                    <Svg width={donutSize} height={donutSize}>
                      <Circle
                        cx={donutSize / 2}
                        cy={donutSize / 2}
                        r={donutR}
                        stroke={semantic.surfaceMuted}
                        strokeWidth={donutStroke}
                        fill="none"
                      />
                      {donutSlices.map((s) => (
                        <Circle
                          key={s.category}
                          cx={donutSize / 2}
                          cy={donutSize / 2}
                          r={donutR}
                          stroke={s.color}
                          strokeWidth={
                            selectedCategoryFilter === s.category ? donutStroke + 4 : donutStroke
                          }
                          strokeDasharray={s.dashArray}
                          strokeDashoffset={s.dashOffset}
                          fill="none"
                          transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                        />
                      ))}
                    </Svg>
                    <View style={styles.donutCenter}>
                      <Text style={[styles.donutTotal, { color: semantic.textPrimary }]} numberOfLines={1}>
                        {formatCurrencyINR(totalExpensePaise, { isPaise: true, hidden: hideAmounts })}
                      </Text>
                      <Text style={[styles.donutTotalSub, { color: semantic.textMuted }]}>
                        Total Spent
                      </Text>
                    </View>
                  </View>

                  <View style={styles.legendList}>
                    {categoryBreakdown.slice(0, 6).map((c) => {
                      const active = selectedCategoryFilter === c.category;
                      return (
                        <Pressable
                          key={c.category}
                          onPress={() =>
                            onSelectCategoryFilter(active ? 'All' : c.category)
                          }
                          style={[
                            styles.legendRow,
                            active && { backgroundColor: semantic.taskPastel, borderRadius: 6 },
                          ]}
                        >
                          <View style={[styles.dot, { backgroundColor: c.color }]} />
                          <Text
                            style={[styles.legendName, { color: semantic.textPrimary }]}
                            numberOfLines={1}
                          >
                            {c.category}
                          </Text>
                          <Text style={[styles.legendPct, { color: semantic.textMuted }]}>
                            {c.percentage}%
                          </Text>
                          <Text style={[styles.legendAmt, { color: semantic.textPrimary }]}>
                            {formatCurrencyINR(c.totalPaise, { isPaise: true, hidden: hideAmounts })}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {analyticsTab === 'categories' && (
          <View style={styles.listTabBody}>
            {categoryBreakdown.length === 0 ? (
              <Text style={[styles.emptyMiniText, { color: semantic.textMuted }]}>
                No expense categories in this period.
              </Text>
            ) : (
              categoryBreakdown.map((c) => {
                const active = selectedCategoryFilter === c.category;
                return (
                  <Pressable
                    key={c.category}
                    onPress={() => onSelectCategoryFilter(active ? 'All' : c.category)}
                    style={[
                      styles.catBarRow,
                      active && { backgroundColor: semantic.taskPastel, borderRadius: 10 },
                    ]}
                  >
                    <View style={styles.catBarTop}>
                      <View style={styles.catNameRow}>
                        <View style={[styles.dot, { backgroundColor: c.color }]} />
                        <Text style={[styles.catLabel, { color: semantic.textPrimary }]}>
                          {c.category}
                        </Text>
                        <Text style={[styles.catCount, { color: semantic.textMuted }]}>
                          ({c.count})
                        </Text>
                      </View>
                      <Text style={[styles.catVal, { color: semantic.textPrimary }]}>
                        {formatCurrencyINR(c.totalPaise, { isPaise: true, hidden: hideAmounts })} ({c.percentage}%)
                      </Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: semantic.surfaceSecondary }]}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${Math.min(100, c.percentage)}%`,
                            backgroundColor: c.color,
                          },
                        ]}
                      />
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>
        )}

        {analyticsTab === 'cashflow' && (
          <View style={styles.listTabBody}>
            <View style={styles.cashflowLegend}>
              <View style={styles.legendChip}>
                <View style={[styles.dot, { backgroundColor: semantic.expenseAccent }]} />
                <Text style={[styles.legendChipText, { color: semantic.textSecondary }]}>
                  Income
                </Text>
              </View>
              <View style={styles.legendChip}>
                <View style={[styles.dot, { backgroundColor: semantic.danger }]} />
                <Text style={[styles.legendChipText, { color: semantic.textSecondary }]}>
                  Expenses
                </Text>
              </View>
            </View>
            <View style={styles.cfChartRow}>
              {cashFlowSeries.slice(-6).map((pt) => {
                const maxCf = Math.max(
                  1,
                  ...cashFlowSeries.map((x) => Math.max(x.incomePaise, x.expensePaise))
                );
                const incH = pt.incomePaise > 0 ? Math.max(8, Math.round((pt.incomePaise / maxCf) * 120)) : 4;
                const expH = pt.expensePaise > 0 ? Math.max(8, Math.round((pt.expensePaise / maxCf) * 120)) : 4;
                return (
                  <View key={pt.key} style={styles.cfCol}>
                    <View style={styles.cfPair}>
                      <View
                        style={[
                          styles.cfBar,
                          { height: incH, backgroundColor: semantic.expenseAccent },
                        ]}
                      />
                      <View
                        style={[styles.cfBar, { height: expH, backgroundColor: semantic.danger }]}
                      />
                    </View>
                    <Text style={[styles.barLbl, { color: semantic.textMuted }]}>{pt.label}</Text>
                    <Text style={[styles.cfNet, { color: semantic.textPrimary }]} numberOfLines={1}>
                      {formatCurrencyINR(pt.incomePaise - pt.expensePaise, {
                        isPaise: true,
                        hidden: hideAmounts,
                      })}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {analyticsTab === 'methods' && (
          <View style={styles.listTabBody}>
            {methodBreakdown.length === 0 ? (
              <Text style={[styles.emptyMiniText, { color: semantic.textMuted }]}>
                No payment method data in this period.
              </Text>
            ) : (
              methodBreakdown.map((m) => (
                <View key={m.method} style={styles.catBarRow}>
                  <View style={styles.catBarTop}>
                    <View style={styles.catNameRow}>
                      <CreditCard size={14} color={semantic.secondary} />
                      <Text style={[styles.catLabel, { color: semantic.textPrimary }]}>
                        {m.method}
                      </Text>
                      <Text style={[styles.catCount, { color: semantic.textMuted }]}>
                        ({m.count} tx)
                      </Text>
                    </View>
                    <Text style={[styles.catVal, { color: semantic.textPrimary }]}>
                      {formatCurrencyINR(m.totalPaise, { isPaise: true, hidden: hideAmounts })} ({m.percentage}%)
                    </Text>
                  </View>
                  <View style={[styles.track, { backgroundColor: semantic.surfaceSecondary }]}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${m.percentage}%`, backgroundColor: semantic.secondary },
                      ]}
                    />
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
  },
  outerStack: {
    flexDirection: 'column',
  },
  budgetCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  analyticsCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  cardTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  rolloverPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rolloverText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
  },
  setupState: {
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  setupIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
    textAlign: 'center',
  },
  setupSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  setupBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  budgetMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  budgetMainMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  ringWrap: {
    width: 128,
    height: 128,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringPct: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 22,
  },
  ringSub: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
  },
  budgetRowsCol: {
    flex: 1,
    gap: 6,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12.5,
  },
  vVal: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 9,
    borderRadius: 10,
    marginTop: 4,
  },
  statusTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12,
  },
  statusSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
  },
  budgetFooterBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  primaryMiniText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  secondaryMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryMiniText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  analyticsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  tabGroup: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  tabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tabBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  trendSplit: {
    flexDirection: 'row',
    gap: 16,
  },
  trendSplitMobile: {
    flexDirection: 'column',
  },
  trendTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  subSectionTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  granularityRow: {
    flexDirection: 'row',
    gap: 4,
  },
  granPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  granText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 10.5,
  },
  tooltipBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexWrap: 'wrap',
  },
  tooltipLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
  },
  tooltipVal: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
  },
  chartBox: {
    height: 150,
    justifyContent: 'flex-end',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 144,
    gap: 6,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  barTrack: {
    flex: 1,
    width: '72%',
    maxWidth: 28,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barLbl: {
    fontSize: 10.5,
  },
  clearSliceText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
  },
  emptyMini: {
    height: 140,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  emptyMiniText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    textAlign: 'center',
  },
  donutSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  donutWrap: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    maxWidth: 82,
  },
  donutTotal: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 13.5,
  },
  donutTotalSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 10,
  },
  legendList: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendName: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
  },
  legendPct: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
  },
  legendAmt: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
  },
  listTabBody: {
    gap: 10,
    paddingTop: 4,
  },
  catBarRow: {
    gap: 5,
    padding: 6,
  },
  catBarTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  catNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  catCount: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
  },
  catVal: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  cashflowLegend: {
    flexDirection: 'row',
    gap: 14,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendChipText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  cfChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 158,
    gap: 8,
    paddingTop: 10,
  },
  cfCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  cfPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  cfBar: {
    width: 14,
    borderRadius: 5,
  },
  cfNet: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 10,
  },
});
