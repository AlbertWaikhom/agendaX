import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import {
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  CalendarClock,
  Pencil,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrencyINR } from '../../types/finance';
import { ThemeShadows, ThemeTypography } from '../../theme';

interface FinancialSummaryRowProps {
  totalExpensePaise: number;
  totalIncomePaise: number;
  budgetPaise: number;
  isBudgetConfigured: boolean;
  netCashFlowPaise: number;
  upcomingPaise: number;
  upcomingCount: number;
  expenseDeltaPct: number | null;
  incomeDeltaPct: number | null;
  expenseTrendValues: number[];
  incomeTrendValues: number[];
  hideAmounts: boolean;
  isMobile: boolean;
  onEditBudget: () => void;
  onPressUpcoming: () => void;
}

const MiniSparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  const pts = values.length >= 2 ? values : [0, 0, 0, 0];
  const max = Math.max(...pts, 1);
  const w = 52;
  const h = 22;
  const coords = pts
    .map((v, i) => {
      const x = (i / Math.max(1, pts.length - 1)) * w;
      const y = h - 3 - ((v / max) * (h - 6));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <Svg width={w} height={h}>
      <Polyline
        points={coords}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export const FinancialSummaryRow: React.FC<FinancialSummaryRowProps> = React.memo(
  ({
    totalExpensePaise,
    totalIncomePaise,
    budgetPaise,
    isBudgetConfigured,
    netCashFlowPaise,
    upcomingPaise,
    upcomingCount,
    expenseDeltaPct,
    incomeDeltaPct,
    expenseTrendValues,
    incomeTrendValues,
    hideAmounts,
    isMobile,
    onEditBudget,
    onPressUpcoming,
  }) => {
    const { semantic, isDark } = useTheme();

    const remainingPaise = budgetPaise - totalExpensePaise;
    const budgetUsedPct = budgetPaise > 0 ? Math.round((totalExpensePaise / budgetPaise) * 1000) / 10 : 0;
    const remainingPct = budgetPaise > 0 ? Math.max(0, Math.round(((budgetPaise - totalExpensePaise) / budgetPaise) * 1000) / 10) : 0;
    const isOverspent = isBudgetConfigured && remainingPaise < 0;

    const cards = [
      {
        key: 'expenses',
        title: 'Total Expenses',
        value: formatCurrencyINR(totalExpensePaise, { isPaise: true, hidden: hideAmounts }),
        icon: <Wallet size={16} color={semantic.danger} />,
        iconBg: semantic.dangerBg,
        badge:
          expenseDeltaPct !== null ? (
            <View
              style={[
                styles.deltaBadge,
                {
                  backgroundColor:
                    expenseDeltaPct > 0 ? semantic.dangerBg : semantic.successBg,
                },
              ]}
            >
              {expenseDeltaPct > 0 ? (
                <ArrowUpRight size={11} color={semantic.danger} />
              ) : (
                <ArrowDownRight size={11} color={semantic.success} />
              )}
              <Text
                style={[
                  styles.deltaText,
                  { color: expenseDeltaPct > 0 ? semantic.danger : semantic.success },
                ]}
              >
                {expenseDeltaPct > 0 ? '+' : ''}
                {expenseDeltaPct}% vs prev
              </Text>
            </View>
          ) : (
            <Text style={[styles.hintText, { color: semantic.textMuted }]}>Selected period</Text>
          ),
        spark: <MiniSparkline values={expenseTrendValues} color={semantic.danger} />,
      },
      {
        key: 'income',
        title: 'Total Income',
        value: formatCurrencyINR(totalIncomePaise, { isPaise: true, hidden: hideAmounts }),
        icon: <TrendingUp size={16} color={semantic.expenseAccent} />,
        iconBg: semantic.expensePastel,
        badge:
          incomeDeltaPct !== null ? (
            <View
              style={[
                styles.deltaBadge,
                {
                  backgroundColor:
                    incomeDeltaPct >= 0 ? semantic.successBg : semantic.dangerBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.deltaText,
                  { color: incomeDeltaPct >= 0 ? semantic.success : semantic.danger },
                ]}
              >
                {incomeDeltaPct >= 0 ? '+' : ''}
                {incomeDeltaPct}% vs prev
              </Text>
            </View>
          ) : (
            <Text style={[styles.hintText, { color: semantic.textMuted }]}>Recorded inflows</Text>
          ),
        spark: <MiniSparkline values={incomeTrendValues} color={semantic.expenseAccent} />,
      },
      {
        key: 'budget',
        title: 'Monthly Budget',
        value: isBudgetConfigured
          ? formatCurrencyINR(budgetPaise, { isPaise: true, hidden: hideAmounts })
          : 'Not set',
        icon: <CalendarClock size={16} color={semantic.primary} />,
        iconBg: semantic.taskPastel,
        onPress: onEditBudget,
        badge: (
          <View style={styles.inlineMeta}>
            <Text style={[styles.hintText, { color: semantic.primary }]}>
              {isBudgetConfigured ? `${budgetUsedPct}% utilized` : 'Tap to configure'}
            </Text>
            <Pencil size={11} color={semantic.primary} />
          </View>
        ),
      },
      {
        key: 'remaining',
        title: isOverspent ? 'Over Budget' : 'Remaining Budget',
        value: isBudgetConfigured
          ? formatCurrencyINR(Math.abs(remainingPaise), { isPaise: true, hidden: hideAmounts })
          : '—',
        icon: <PiggyBank size={16} color={isOverspent ? semantic.danger : semantic.success} />,
        iconBg: isOverspent ? semantic.dangerBg : semantic.successBg,
        badge: isBudgetConfigured ? (
          <View
            style={[
              styles.deltaBadge,
              { backgroundColor: isOverspent ? semantic.dangerBg : semantic.successBg },
            ]}
          >
            <Text
              style={[
                styles.deltaText,
                { color: isOverspent ? semantic.danger : semantic.success },
              ]}
            >
              {isOverspent ? 'Budget exceeded' : `${remainingPct}% left`}
            </Text>
          </View>
        ) : (
          <Text style={[styles.hintText, { color: semantic.textMuted }]}>No limit set</Text>
        ),
      },
      {
        key: 'cashflow',
        title: 'Net Cash Flow',
        value: formatCurrencyINR(netCashFlowPaise, { isPaise: true, hidden: hideAmounts }),
        icon:
          netCashFlowPaise >= 0 ? (
            <TrendingUp size={16} color={semantic.expenseAccent} />
          ) : (
            <TrendingDown size={16} color={semantic.danger} />
          ),
        iconBg: netCashFlowPaise >= 0 ? semantic.expensePastel : semantic.dangerBg,
        badge: (
          <View
            style={[
              styles.deltaBadge,
              {
                backgroundColor:
                  netCashFlowPaise >= 0 ? semantic.successBg : semantic.dangerBg,
              },
            ]}
          >
            <Text
              style={[
                styles.deltaText,
                { color: netCashFlowPaise >= 0 ? semantic.success : semantic.danger },
              ]}
            >
              {netCashFlowPaise >= 0 ? 'Positive flow' : 'Net deficit'}
            </Text>
          </View>
        ),
      },
      {
        key: 'upcoming',
        title: 'Upcoming Payments',
        value: formatCurrencyINR(upcomingPaise, { isPaise: true, hidden: hideAmounts }),
        icon: <BellRing size={16} color={semantic.warningText} />,
        iconBg: semantic.warningBg,
        onPress: onPressUpcoming,
        badge: (
          <Text style={[styles.hintText, { color: semantic.warningText }]}>
            {upcomingCount} due in next 30d
          </Text>
        ),
      },
    ];

    if (isMobile) {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mobileScroll}
        >
          {cards.map((c) => (
            <Pressable
              key={c.key}
              onPress={c.onPress}
              style={[
                styles.mobileCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
                !isDark && ThemeShadows.sm,
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: c.iconBg }]}>{c.icon}</View>
                <Text style={[styles.cardTitle, { color: semantic.textSecondary }]} numberOfLines={1}>
                  {c.title}
                </Text>
              </View>
              <Text style={[styles.cardValue, { color: semantic.textPrimary }]} numberOfLines={1}>
                {c.value}
              </Text>
              <View style={styles.cardBottom}>{c.badge}</View>
            </Pressable>
          ))}
        </ScrollView>
      );
    }

    return (
      <View style={styles.grid}>
        {cards.map((c) => (
          <Pressable
            key={c.key}
            onPress={c.onPress}
            style={[
              styles.card,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
              !isDark && ThemeShadows.sm,
            ]}
          >
            <View style={styles.cardTop}>
              <View style={[styles.iconBox, { backgroundColor: c.iconBg }]}>{c.icon}</View>
              <Text style={[styles.cardTitle, { color: semantic.textSecondary }]} numberOfLines={1}>
                {c.title}
              </Text>
            </View>

            <View style={styles.valueRow}>
              <Text style={[styles.cardValue, { color: semantic.textPrimary }]} numberOfLines={1}>
                {c.value}
              </Text>
              {c.spark}
            </View>

            <View style={styles.cardBottom}>{c.badge}</View>
          </Pressable>
        ))}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    flex: 1,
    minWidth: 185,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  mobileScroll: {
    gap: 10,
    paddingRight: 8,
  },
  mobileCard: {
    width: 170,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardValue: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  deltaText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
  hintText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
