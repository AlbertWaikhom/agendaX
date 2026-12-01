import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Pencil, Wallet, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { CategoryBreakdown } from '../../services/expenseService';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { EmptyState } from './EmptyState';

interface MonthlyExpenseChartProps {
  categories: CategoryBreakdown[];
  totalSpent: number;
  monthlyBudget?: number;
  currencySymbol?: string;
  compact?: boolean;
  delay?: number;
  onSaveBudget: (budget: number | undefined) => void;
  onPressAddExpense: () => void;
}

const SLICE_PALETTE = ['#635BDB', '#4379DE', '#27BF91', '#F5B942', '#EF6575', '#9B6BE8'];

export const MonthlyExpenseChart: React.FC<MonthlyExpenseChartProps> = React.memo(
  ({
    categories,
    totalSpent,
    monthlyBudget,
    currencySymbol = '₹',
    compact = false,
    delay = 250,
    onSaveBudget,
    onPressAddExpense,
  }) => {
    const { semantic, isDark } = useTheme();
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [budgetModalOpen, setBudgetModalOpen] = useState(false);
    const [budgetDraft, setBudgetDraft] = useState(monthlyBudget ? String(monthlyBudget) : '');

    const topCategories = useMemo(() => categories.slice(0, 6), [categories]);
    const activeCategoryObj = useMemo(
      () => topCategories.find((c) => c.category === selectedCategory) || null,
      [selectedCategory, topCategories]
    );

    const budgetRatio =
      monthlyBudget && monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : null;
    const remainingBudget =
      monthlyBudget && monthlyBudget > 0 ? monthlyBudget - totalSpent : null;

    const size = compact ? 112 : 124;
    const strokeWidth = 14;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    let cumulativePct = 0;

    const handleConfirmBudget = () => {
      const parsed = Number(budgetDraft.replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(parsed) && parsed > 0) onSaveBudget(Math.round(parsed));
      else onSaveBudget(undefined);
      setBudgetModalOpen(false);
    };

    return (
      <>
        <AnimatedContainer delay={delay} compact={compact}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBox, { backgroundColor: semantic.expensePastel }]}>
                <Wallet size={16} color={semantic.expenseAccent} strokeWidth={2.2} />
              </View>
              <Text style={[styles.title, { color: semantic.textPrimary }]}>Monthly Expenses</Text>
            </View>

            <View style={styles.headerRight}>
              <Text style={[styles.totalAmount, { color: semantic.textPrimary }]}>
                {currencySymbol}
                {totalSpent.toLocaleString()}
                {monthlyBudget ? (
                  <Text style={[styles.budgetDenominator, { color: semantic.textSecondary }]}>
                    {` / ${currencySymbol}${monthlyBudget.toLocaleString()}`}
                  </Text>
                ) : null}
              </Text>
              <Pressable
                onPress={() => {
                  setBudgetDraft(monthlyBudget ? String(monthlyBudget) : '');
                  setBudgetModalOpen(true);
                }}
                style={[styles.budgetPillBtn, { backgroundColor: semantic.expensePastel }]}
              >
                <Pencil size={11} color={semantic.expenseAccent} />
                <Text style={[styles.budgetPillText, { color: semantic.expenseAccent }]}>
                  {monthlyBudget ? 'Budget' : 'Set Budget'}
                </Text>
              </Pressable>
            </View>
          </View>

          {monthlyBudget && remainingBudget !== null && (
            <View style={[styles.budgetSubRow, { borderBottomColor: semantic.divider }]}>
              <Text style={[styles.budgetMetaText, { color: semantic.textSecondary }]}>
                {remainingBudget >= 0
                  ? `${currencySymbol}${remainingBudget.toLocaleString()} remaining`
                  : `${currencySymbol}${Math.abs(remainingBudget).toLocaleString()} over budget`}
              </Text>
              <Text
                style={[
                  styles.budgetPctText,
                  { color: (budgetRatio || 0) > 100 ? semantic.danger : semantic.successText },
                ]}
              >
                {budgetRatio}% used
              </Text>
            </View>
          )}

          {topCategories.length === 0 || totalSpent === 0 ? (
            <EmptyState
              icon={<Wallet size={22} color={semantic.expenseAccent} strokeWidth={2} />}
              title="No expenses logged this month"
              subtitle="Track spending by category to see your live breakdown and budget progress."
              actionLabel="Add Expense"
              onAction={onPressAddExpense}
              accentColor={semantic.expenseAccent}
              compact={compact}
            />
          ) : (
            <View style={styles.chartBody}>
              <View style={[styles.donutWrap, { width: size, height: size }]}>
                <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                  <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={semantic.surfaceMuted}
                    strokeWidth={strokeWidth}
                    fill="none"
                  />
                  {topCategories.map((cat, idx) => {
                    const pct = Math.max(cat.total / totalSpent, 0.02);
                    const dashLength = pct * circumference;
                    const rotation = cumulativePct * 360 - 90;
                    cumulativePct += pct;
                    const color = cat.color || SLICE_PALETTE[idx % SLICE_PALETTE.length];
                    const isSelected = selectedCategory === cat.category;
                    const isDimmed = selectedCategory !== null && !isSelected;

                    return (
                      <Circle
                        key={cat.category}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={color}
                        strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                        strokeOpacity={isDimmed ? 0.35 : 0.95}
                        strokeDasharray={`${Math.max(dashLength - 3, 2)} ${circumference}`}
                        strokeLinecap="round"
                        fill="none"
                        transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
                      />
                    );
                  })}
                </Svg>

                <View style={styles.donutCenter}>
                  <Text style={[styles.centerValue, { color: semantic.textPrimary }]}>
                    {activeCategoryObj
                      ? `${activeCategoryObj.percentage}%`
                      : budgetRatio !== null
                        ? `${budgetRatio}%`
                        : `${topCategories.length}`}
                  </Text>
                  <Text style={[styles.centerLabel, { color: semantic.textSecondary }]} numberOfLines={1}>
                    {activeCategoryObj
                      ? activeCategoryObj.category
                      : budgetRatio !== null
                        ? 'Used'
                        : topCategories.length === 1
                          ? 'Category'
                          : 'Categories'}
                  </Text>
                </View>
              </View>

              <View style={styles.legendCol}>
                {topCategories.map((cat, idx) => {
                  const color = cat.color || SLICE_PALETTE[idx % SLICE_PALETTE.length];
                  const isSelected = selectedCategory === cat.category;
                  return (
                    <Pressable
                      key={cat.category}
                      onPress={() =>
                        setSelectedCategory((prev) => (prev === cat.category ? null : cat.category))
                      }
                      style={[
                        styles.legendRow,
                        isSelected && {
                          backgroundColor: `${color}16`,
                          borderColor: `${color}45`,
                        },
                      ]}
                    >
                      <View style={[styles.legendDot, { backgroundColor: color }]} />
                      <Text style={[styles.legendName, { color: semantic.textPrimary }]} numberOfLines={1}>
                        {cat.category}
                      </Text>
                      <Text style={[styles.legendAmt, { color: semantic.textSecondary }]}>
                        {currencySymbol}
                        {cat.total.toLocaleString()}
                      </Text>
                      <Text style={[styles.legendPct, { color }]}>{cat.percentage}%</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </AnimatedContainer>

        <Modal
          visible={budgetModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setBudgetModalOpen(false)}
        >
          <Pressable
            style={[styles.modalBackdrop, { backgroundColor: semantic.overlay }]}
            onPress={() => setBudgetModalOpen(false)}
          >
            <Pressable
              style={[
                styles.modalCard,
                {
                  backgroundColor: semantic.surface,
                  borderColor: semantic.border,
                  ...(isDark ? {} : ThemeShadows.lg),
                },
              ]}
              onPress={(e) => e.stopPropagation?.()}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: semantic.textPrimary }]}>
                  Set Monthly Budget
                </Text>
                <Pressable onPress={() => setBudgetModalOpen(false)} hitSlop={8}>
                  <X size={18} color={semantic.textMuted} />
                </Pressable>
              </View>
              <Text style={[styles.modalSub, { color: semantic.textSecondary }]}>
                Track monthly budget utilization locally on this device. Leave empty to clear.
              </Text>
              <TextInput
                value={budgetDraft}
                onChangeText={setBudgetDraft}
                placeholder="e.g. 50000"
                placeholderTextColor={semantic.textMuted}
                keyboardType="numeric"
                style={[
                  styles.budgetInput,
                  {
                    color: semantic.textPrimary,
                    backgroundColor: semantic.surfaceSecondary,
                    borderColor: semantic.border,
                  },
                ]}
                autoFocus
                onSubmitEditing={handleConfirmBudget}
              />
              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => {
                    onSaveBudget(undefined);
                    setBudgetModalOpen(false);
                  }}
                  style={[styles.clearBtn, { backgroundColor: semantic.surfaceSecondary }]}
                >
                  <Text style={[styles.clearBtnText, { color: semantic.textSecondary }]}>Clear</Text>
                </Pressable>
                <Pressable
                  onPress={handleConfirmBudget}
                  style={[styles.saveBtn, { backgroundColor: semantic.success }]}
                >
                  <Text style={styles.saveBtnText}>Save Budget</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </>
    );
  }
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  totalAmount: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14.5,
  },
  budgetDenominator: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
  },
  budgetPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  budgetPillText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
  budgetSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  budgetMetaText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
  },
  budgetPctText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 4,
  },
  donutWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  centerValue: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 18,
  },
  centerLabel: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 10.5,
    maxWidth: 74,
    textAlign: 'center',
  },
  legendCol: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  legendName: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  legendAmt: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
  },
  legendPct: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
    width: 34,
    textAlign: 'right',
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 17,
  },
  modalSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 14,
  },
  budgetInput: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  clearBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  clearBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  saveBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});
