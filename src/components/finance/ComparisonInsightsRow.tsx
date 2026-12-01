import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Repeat,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  ComparisonConfig,
  ComparisonPreset,
  FinancialInsight,
  SubscriptionItem,
  formatCurrencyINR,
} from '../../types/finance';
import { ComparisonResult } from '../../services/financialComparisonService';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { BrandIcon } from './BrandIcon';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface ComparisonInsightsRowProps {
  comparison: ComparisonResult;
  comparisonConfig: ComparisonConfig;
  upcomingSubscriptions: Array<SubscriptionItem & { daysUntil: number; statusLabel: string }>;
  insights: FinancialInsight[];
  hideAmounts: boolean;
  isMobile: boolean;
  isTabletPortrait?: boolean;
  onChangeComparisonConfig: (next: Partial<ComparisonConfig>) => void;
  onManageSubscriptions: () => void;
  onMarkSubscriptionPaid: (sub: SubscriptionItem) => void;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const ComparisonInsightsRow: React.FC<ComparisonInsightsRowProps> = ({
  comparison,
  comparisonConfig,
  upcomingSubscriptions,
  insights,
  hideAmounts,
  isMobile,
  isTabletPortrait,
  onChangeComparisonConfig,
  onManageSubscriptions,
  onMarkSubscriptionPaid,
}) => {
  const { semantic, isDark } = useTheme();
  const [detailsOpen, setDetailsOpen] = useState(false);

  const threeCol = !isMobile && !isTabletPortrait;
  const { periodA, periodB, expenseDiffPct, expenseDiffPaise } = comparison;

  const formatDeltaText = () => {
    if (expenseDiffPct === null) {
      return periodB.expensePaise === 0 && periodA.expensePaise > 0
        ? 'No prior spend'
        : '—';
    }
    return `${expenseDiffPct > 0 ? '+' : ''}${expenseDiffPct}% vs ${periodB.label}`;
  };

  return (
    <View style={[styles.row, !threeCol && styles.stack]}>
      {/* CARD 1: Financial Comparison */}
      <View
        style={[
          styles.card,
          threeCol && { flex: 1.15 },
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <ArrowLeftRight size={15} color={semantic.primary} />
            <Text style={[styles.cardTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
              {periodA.label} vs {periodB.label}
            </Text>
          </View>
          <Pressable onPress={() => setDetailsOpen(true)} style={styles.linkBtn}>
            <Text style={[styles.linkText, { color: semantic.primary }]}>View Details</Text>
            <ArrowRight size={13} color={semantic.primary} />
          </Pressable>
        </View>

        <View style={styles.subGrid}>
          <View style={[styles.miniBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <Text style={[styles.miniLbl, { color: semantic.textMuted }]}>Total Spent</Text>
            <Text style={[styles.miniVal, { color: semantic.textPrimary }]}>
              {formatCurrencyINR(periodA.expensePaise, { isPaise: true, hidden: hideAmounts })}
            </Text>
            <Text
              style={[
                styles.miniDelta,
                {
                  color:
                    expenseDiffPaise > 0
                      ? semantic.danger
                      : expenseDiffPaise < 0
                      ? semantic.success
                      : semantic.textMuted,
                },
              ]}
            >
              {formatDeltaText()}
            </Text>
          </View>

          <View style={[styles.miniBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <Text style={[styles.miniLbl, { color: semantic.textMuted }]}>Avg. Daily Spend</Text>
            <Text style={[styles.miniVal, { color: semantic.textPrimary }]}>
              {formatCurrencyINR(periodA.avgDailyExpensePaise, {
                isPaise: true,
                hidden: hideAmounts,
              })}
            </Text>
            <Text style={[styles.miniDelta, { color: semantic.textSecondary }]}>
              Prev: {formatCurrencyINR(periodB.avgDailyExpensePaise, { isPaise: true, hidden: hideAmounts })}
            </Text>
          </View>

          <View style={[styles.miniBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <Text style={[styles.miniLbl, { color: semantic.textMuted }]}>Top Category</Text>
            <Text style={[styles.miniVal, { color: semantic.textPrimary }]} numberOfLines={1}>
              {periodA.topCategory?.category || '—'}
            </Text>
            <Text style={[styles.miniDelta, { color: semantic.textSecondary }]}>
              {periodA.topCategory
                ? formatCurrencyINR(periodA.topCategory.totalPaise, {
                    isPaise: true,
                    hidden: hideAmounts,
                  })
                : 'No expenses'}
            </Text>
          </View>

          <View style={[styles.miniBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <Text style={[styles.miniLbl, { color: semantic.textMuted }]}>Difference</Text>
            <Text
              style={[
                styles.miniVal,
                {
                  color:
                    expenseDiffPaise > 0
                      ? semantic.danger
                      : expenseDiffPaise < 0
                      ? semantic.success
                      : semantic.textPrimary,
                },
              ]}
            >
              {expenseDiffPaise >= 0 ? '+' : '-'}
              {formatCurrencyINR(Math.abs(expenseDiffPaise), {
                isPaise: true,
                hidden: hideAmounts,
              })}
            </Text>
            <Text style={[styles.miniDelta, { color: semantic.textSecondary }]}>
              Net flow diff: {formatCurrencyINR(comparison.netCashFlowDiffPaise, { isPaise: true, hidden: hideAmounts })}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            onChangeComparisonConfig({ matchingDaysOnly: !comparisonConfig.matchingDaysOnly })
          }
          style={[
            styles.matchingToggle,
            {
              backgroundColor: comparisonConfig.matchingDaysOnly
                ? semantic.taskPastel
                : semantic.surfaceSecondary,
              borderColor: comparisonConfig.matchingDaysOnly ? semantic.primary : semantic.border,
            },
          ]}
        >
          <View
            style={[
              styles.checkCircle,
              {
                backgroundColor: comparisonConfig.matchingDaysOnly
                  ? semantic.primary
                  : 'transparent',
                borderColor: comparisonConfig.matchingDaysOnly
                  ? semantic.primary
                  : semantic.textMuted,
              },
            ]}
          >
            {comparisonConfig.matchingDaysOnly && <Check size={10} color="#FFFFFF" />}
          </View>
          <Text style={[styles.matchingText, { color: semantic.textPrimary }]}>
            Matching-days fair comparison
          </Text>
        </Pressable>
      </View>

      {/* CARD 2: Recurring Bills & Subscriptions */}
      <View
        style={[
          styles.card,
          threeCol && { flex: 1 },
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <Repeat size={15} color={semantic.secondary} />
            <Text style={[styles.cardTitle, { color: semantic.textPrimary }]}>
              Recurring / Subscriptions
            </Text>
          </View>
          <Pressable onPress={onManageSubscriptions} style={styles.linkBtn}>
            <Text style={[styles.linkText, { color: semantic.primary }]}>Manage</Text>
            <ArrowRight size={13} color={semantic.primary} />
          </Pressable>
        </View>

        {upcomingSubscriptions.length === 0 ? (
          <View style={[styles.emptySubBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <Text style={[styles.emptySubText, { color: semantic.textMuted }]}>
              No active subscriptions or bills yet. Tap Manage to add Netflix, Rent, WiFi, etc.
            </Text>
          </View>
        ) : (
          <View style={styles.subsList}>
            {upcomingSubscriptions.slice(0, 4).map((sub) => {
              const dueBg =
                sub.daysUntil < 0
                  ? semantic.dangerBg
                  : sub.daysUntil <= 2
                  ? semantic.warningBg
                  : semantic.taskPastel;
              const dueFg =
                sub.daysUntil < 0
                  ? semantic.danger
                  : sub.daysUntil <= 2
                  ? semantic.warningText
                  : semantic.primary;

              return (
                <View key={sub.id} style={styles.subItemRow}>
                  <BrandIcon
                    brandId={sub.brandId}
                    name={sub.name}
                    customIconUri={sub.customIconUri}
                    size={36}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.subName, { color: semantic.textPrimary }]}
                      numberOfLines={1}
                    >
                      {sub.name}
                    </Text>
                    <Text style={[styles.subKind, { color: semantic.textMuted }]}>
                      {sub.kind === 'bill' ? 'Recurring' : 'Subscription'} • {sub.frequency}
                    </Text>
                  </View>

                  <View style={[styles.duePill, { backgroundColor: dueBg }]}>
                    <Text style={[styles.dueText, { color: dueFg }]}>
                      {sub.daysUntil <= 1 ? sub.statusLabel : `Due ${sub.nextBillingDate.slice(5)}`}
                    </Text>
                  </View>

                  <Text style={[styles.subAmt, { color: semantic.textPrimary }]}>
                    {formatCurrencyINR(sub.amountPaise, { isPaise: true, hidden: hideAmounts })}
                  </Text>

                  <Pressable
                    onPress={() => onMarkSubscriptionPaid(sub)}
                    accessibilityLabel={`Record ${sub.name} payment`}
                    style={[styles.payQuickBtn, { backgroundColor: semantic.expensePastel }]}
                  >
                    <Check size={12} color={semantic.expenseAccent} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* CARD 3: Smart Offline Insights */}
      <View
        style={[
          styles.card,
          threeCol && { flex: 1 },
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <Sparkles size={15} color={semantic.brandAccent} />
            <Text style={[styles.cardTitle, { color: semantic.textPrimary }]}>Smart Insights</Text>
          </View>
        </View>

        {insights.length === 0 ? (
          <View style={[styles.emptySubBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <Text style={[styles.emptySubText, { color: semantic.textMuted }]}>
              Add transactions, budgets, or subscriptions to unlock local financial insights.
            </Text>
          </View>
        ) : (
          <View style={styles.insightsList}>
            {insights.slice(0, 3).map((ins) => {
              const bg =
                ins.tone === 'positive'
                  ? semantic.successBg
                  : ins.tone === 'warning'
                  ? semantic.warningBg
                  : ins.tone === 'danger'
                  ? semantic.dangerBg
                  : semantic.taskPastel;
              const fg =
                ins.tone === 'positive'
                  ? semantic.successText
                  : ins.tone === 'warning'
                  ? semantic.warningText
                  : ins.tone === 'danger'
                  ? semantic.danger
                  : semantic.primary;

              return (
                <View key={ins.id} style={[styles.insightItem, { backgroundColor: bg }]}>
                  <View style={styles.insightTop}>
                    {ins.tone === 'positive' ? (
                      <TrendingDown size={14} color={fg} />
                    ) : (
                      <TrendingUp size={14} color={fg} />
                    )}
                    <Text style={[styles.insightTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                      {ins.title}
                    </Text>
                  </View>
                  <Text style={[styles.insightMsg, { color: semantic.textSecondary }]} numberOfLines={2}>
                    {ins.message}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Full Comparison Drawer / Modal */}
      <ResponsiveModal
        visible={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Financial Comparison Engine"
        subtitle="Compare any two months, years, weeks, or matching days side-by-side"
      >
        <View style={{ gap: 14 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {(
              [
                { id: 'this_month_vs_last_month', label: 'This Month vs Last Month' },
                { id: 'selected_month_vs_previous', label: 'Selected Month vs Prev' },
                { id: 'custom_months', label: 'Any Two Months' },
                { id: 'this_year_vs_last_year', label: 'This Year vs Last Year' },
                { id: 'this_week_vs_last_week', label: 'This Week vs Last Week' },
              ] as Array<{ id: ComparisonPreset; label: string }>
            ).map((opt) => {
              const active = comparisonConfig.preset === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => onChangeComparisonConfig({ preset: opt.id })}
                  style={[
                    styles.compModeChip,
                    {
                      backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: ThemeTypography.fonts.displaySemiBold,
                      fontSize: 12,
                      color: active ? '#FFFFFF' : semantic.textPrimary,
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {comparisonConfig.preset === 'custom_months' && (
            <View style={{ gap: 8 }}>
              <Text style={[styles.modalLbl, { color: semantic.textSecondary }]}>
                Compare Month A vs Month B
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 5 }}>
                {MONTH_LABELS.map((lbl, idx) => {
                  const m = idx + 1;
                  const active = (comparisonConfig.periodAMonth || 1) === m;
                  return (
                    <Pressable
                      key={`a_${m}`}
                      onPress={() => onChangeComparisonConfig({ periodAMonth: m })}
                      style={[
                        styles.monthPick,
                        { backgroundColor: active ? semantic.primary : semantic.surfaceSecondary },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : semantic.textPrimary, fontSize: 11.5 }}>
                        A: {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 5 }}>
                {MONTH_LABELS.map((lbl, idx) => {
                  const m = idx + 1;
                  const active = (comparisonConfig.periodBMonth || 1) === m;
                  return (
                    <Pressable
                      key={`b_${m}`}
                      onPress={() => onChangeComparisonConfig({ periodBMonth: m })}
                      style={[
                        styles.monthPick,
                        { backgroundColor: active ? semantic.secondary : semantic.surfaceSecondary },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : semantic.textPrimary, fontSize: 11.5 }}>
                        B: {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Side-by-side summary table */}
          <View style={[styles.compSummaryBox, { backgroundColor: semantic.surfaceSecondary }]}>
            <View style={styles.compSummaryCol}>
              <Text style={[styles.miniLbl, { color: semantic.primary }]}>{periodA.label}</Text>
              <Text style={[styles.miniVal, { color: semantic.textPrimary }]}>
                Spend: {formatCurrencyINR(periodA.expensePaise, { isPaise: true, hidden: hideAmounts })}
              </Text>
              <Text style={[styles.miniDelta, { color: semantic.expenseAccent }]}>
                Income: {formatCurrencyINR(periodA.incomePaise, { isPaise: true, hidden: hideAmounts })}
              </Text>
            </View>
            <View style={styles.compSummaryCol}>
              <Text style={[styles.miniLbl, { color: semantic.secondary }]}>{periodB.label}</Text>
              <Text style={[styles.miniVal, { color: semantic.textPrimary }]}>
                Spend: {formatCurrencyINR(periodB.expensePaise, { isPaise: true, hidden: hideAmounts })}
              </Text>
              <Text style={[styles.miniDelta, { color: semantic.expenseAccent }]}>
                Income: {formatCurrencyINR(periodB.incomePaise, { isPaise: true, hidden: hideAmounts })}
              </Text>
            </View>
          </View>

          {/* Category-wise Comparison Table */}
          <Text style={[styles.modalLbl, { color: semantic.textPrimary }]}>
            Category-wise Breakdown
          </Text>
          {comparison.categoryComparisons.length === 0 ? (
            <Text style={{ color: semantic.textMuted, fontSize: 12.5 }}>
              No expenses found in either selected period.
            </Text>
          ) : (
            comparison.categoryComparisons.map((row) => (
              <View
                key={row.category}
                style={[styles.catCompRow, { borderBottomColor: semantic.divider }]}
              >
                <View style={{ flex: 1.3 }}>
                  <Text style={[styles.catCompName, { color: semantic.textPrimary }]}>
                    {row.category}
                  </Text>
                </View>
                <Text style={[styles.catCompNum, { color: semantic.textPrimary }]}>
                  {formatCurrencyINR(row.periodAPaise, { isPaise: true, hidden: hideAmounts })}
                </Text>
                <Text style={[styles.catCompNum, { color: semantic.textSecondary }]}>
                  {formatCurrencyINR(row.periodBPaise, { isPaise: true, hidden: hideAmounts })}
                </Text>
                <Text
                  style={[
                    styles.catCompDelta,
                    {
                      color:
                        row.diffPaise > 0
                          ? semantic.danger
                          : row.diffPaise < 0
                          ? semantic.success
                          : semantic.textMuted,
                    },
                  ]}
                >
                  {row.diffPct === null
                    ? '—'
                    : `${row.diffPct > 0 ? '+' : ''}${row.diffPct}%`}
                </Text>
              </View>
            ))
          )}
        </View>
      </ResponsiveModal>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
  },
  stack: {
    flexDirection: 'column',
  },
  card: {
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
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
    flexShrink: 1,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  linkText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  subGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  miniBox: {
    width: '48.2%',
    flexGrow: 1,
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
  miniLbl: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11,
  },
  miniVal: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 15,
  },
  miniDelta: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
  matchingToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  checkCircle: {
    width: 16,
    height: 16,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchingText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  emptySubBox: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  emptySubText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  subsList: {
    gap: 10,
  },
  subItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subName: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
  },
  subKind: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  duePill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  dueText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10.5,
  },
  subAmt: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  payQuickBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightsList: {
    gap: 8,
  },
  insightItem: {
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
  insightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  insightTitle: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
  },
  insightMsg: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  compModeChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  modalLbl: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  monthPick: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  compSummaryBox: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  compSummaryCol: {
    flex: 1,
    gap: 4,
  },
  catCompRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  catCompName: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  catCompNum: {
    width: 72,
    textAlign: 'right',
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  catCompDelta: {
    width: 58,
    textAlign: 'right',
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12,
  },
});
