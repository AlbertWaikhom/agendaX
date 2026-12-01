import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AlertCircle, CalendarClock, Check, Copy, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  CategoryBudget,
  MonthlyBudget,
  formatCurrencyINR,
  fromPaise,
  toPaise,
} from '../../types/finance';
import { EXPENSE_CATEGORY_COLORS } from '../../services/expenseService';
import { ThemeTypography } from '../../theme';
import { generateUniqueId } from '../../utils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DEFAULT_BUDGET_CATEGORIES = [
  'Food & Dining',
  'Rent',
  'Shopping',
  'Travel',
  'Utilities',
  'Entertainment',
  'Health',
  'Subscriptions',
  'Education',
  'Others',
];

interface BudgetDrawerProps {
  visible: boolean;
  initialYear: number;
  initialMonth: number;
  budgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  onClose: () => void;
  onSave: (
    budget: MonthlyBudget,
    categoryLimits: Array<{ category: string; limitPaise: number; alertThreshold?: number }>
  ) => Promise<void>;
  onDelete: (budgetId: string) => Promise<void>;
  onCopyPreviousMonth: (targetYear: number, targetMonth: number) => Promise<boolean>;
  onApplyToFutureMonths: (sourceYear: number, sourceMonth: number, count: number) => Promise<number>;
}

export const BudgetDrawer: React.FC<BudgetDrawerProps> = ({
  visible,
  initialYear,
  initialMonth,
  budgets,
  categoryBudgets,
  onClose,
  onSave,
  onDelete,
  onCopyPreviousMonth,
  onApplyToFutureMonths,
}) => {
  const { semantic } = useTheme();
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [name, setName] = useState('');
  const [totalText, setTotalText] = useState('');
  const [rollover, setRollover] = useState(false);
  const [thresholds, setThresholds] = useState<number[]>([50, 75, 90, 100]);
  const [catInputs, setCatInputs] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const existingBudget = useMemo(
    () => budgets.find((b) => b.year === year && b.month === month) || null,
    [budgets, month, year]
  );

  useEffect(() => {
    if (!visible) return;
    setYear(initialYear);
    setMonth(initialMonth);
    setStatusMessage(null);
  }, [initialMonth, initialYear, visible]);

  useEffect(() => {
    if (!visible) return;
    if (existingBudget) {
      setName(existingBudget.name);
      setTotalText(String(fromPaise(existingBudget.totalPaise)));
      setRollover(existingBudget.rolloverEnabled);
      setThresholds(existingBudget.alertThresholds || [50, 75, 90, 100]);
      const allocs = categoryBudgets.filter((cb) => cb.budgetId === existingBudget.id);
      const map: Record<string, string> = {};
      allocs.forEach((a) => {
        map[a.category] = String(fromPaise(a.limitPaise));
      });
      setCatInputs(map);
    } else {
      setName(`${MONTH_NAMES[month - 1].slice(0, 3)} ${year} Budget`);
      setTotalText('');
      setRollover(false);
      setThresholds([50, 75, 90, 100]);
      setCatInputs({});
    }
  }, [categoryBudgets, existingBudget, month, visible, year]);

  const totalPaise = toPaise(parseFloat(totalText.replace(/,/g, '')) || 0);
  const totalAllocatedPaise = useMemo(() => {
    return Object.values(catInputs).reduce(
      (sum, val) => sum + toPaise(parseFloat(val.replace(/,/g, '')) || 0),
      0
    );
  }, [catInputs]);

  const isOverAllocated = totalPaise > 0 && totalAllocatedPaise > totalPaise;

  const toggleThreshold = (pct: number) => {
    setThresholds((prev) =>
      prev.includes(pct) ? prev.filter((x) => x !== pct) : [...prev, pct].sort((a, b) => a - b)
    );
  };

  const handleSave = async () => {
    if (saving) return;
    if (totalPaise <= 0) {
      setStatusMessage({ text: 'Enter a valid monthly budget greater than ₹0.', isError: true });
      return;
    }
    if (isOverAllocated) {
      setStatusMessage({
        text: `Category allocations (${formatCurrencyINR(totalAllocatedPaise, {
          isPaise: true,
        })}) exceed total budget (${formatCurrencyINR(totalPaise, {
          isPaise: true,
        })}). Reduce category limits or increase total budget.`,
        isError: true,
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      const now = new Date().toISOString();
      const budgetObj: MonthlyBudget = {
        id: existingBudget?.id || generateUniqueId('bud'),
        name: name.trim() || `${MONTH_NAMES[month - 1].slice(0, 3)} ${year} Budget`,
        year,
        month,
        totalPaise,
        currency: 'INR',
        rolloverEnabled: rollover,
        alertThresholds: thresholds,
        createdAt: existingBudget?.createdAt || now,
        updatedAt: now,
      };
      const catLimits = Object.entries(catInputs)
        .map(([category, raw]) => ({
          category,
          limitPaise: toPaise(parseFloat(raw.replace(/,/g, '')) || 0),
          alertThreshold: thresholds[1] || 75,
        }))
        .filter((x) => x.limitPaise > 0);

      await onSave(budgetObj, catLimits);
      onClose();
    } catch (e: any) {
      setStatusMessage({ text: e?.message || 'Failed to save budget.', isError: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Monthly Budget Configuration"
      subtitle="Set independent budgets and category caps per month & year"
      footer={
        <View style={styles.footerRow}>
          {existingBudget && (
            <Pressable
              onPress={async () => {
                await onDelete(existingBudget.id);
                onClose();
              }}
              style={[styles.delBtn, { backgroundColor: semantic.dangerBg }]}
            >
              <Trash2 size={16} color={semantic.danger} />
            </Pressable>
          )}
          <Pressable
            onPress={onClose}
            style={[
              styles.footerBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.footerBtnText, { color: semantic.textPrimary }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.footerBtn, { backgroundColor: semantic.primary, opacity: saving ? 0.65 : 1 }]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={[styles.footerBtnText, { color: '#FFFFFF' }]}>
              {saving ? 'Saving...' : 'Save Budget'}
            </Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.body}>
        {/* Year + Month Selector */}
        <View style={styles.ymHeader}>
          <View style={styles.yearStepper}>
            <Pressable
              onPress={() => setYear((y) => y - 1)}
              style={[styles.stepBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <Text style={{ color: semantic.textPrimary, fontWeight: '700' }}>‹</Text>
            </Pressable>
            <Text style={[styles.yearLabel, { color: semantic.textPrimary }]}>{year}</Text>
            <Pressable
              onPress={() => setYear((y) => y + 1)}
              style={[styles.stepBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <Text style={{ color: semantic.textPrimary, fontWeight: '700' }}>›</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={async () => {
              const ok = await onCopyPreviousMonth(year, month);
              setStatusMessage(
                ok
                  ? { text: 'Copied previous month budget configuration.', isError: false }
                  : { text: 'No budget found for the previous month.', isError: true }
              );
            }}
            style={[
              styles.helperPill,
              { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}35` },
            ]}
          >
            <Copy size={12} color={semantic.primary} />
            <Text style={[styles.helperPillText, { color: semantic.primary }]}>
              Copy Prev Month
            </Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthsRow}>
          {MONTH_NAMES.map((mName, idx) => {
            const mNum = idx + 1;
            const active = month === mNum;
            const hasSaved = budgets.some((b) => b.year === year && b.month === mNum);
            return (
              <Pressable
                key={mName}
                onPress={() => setMonth(mNum)}
                style={[
                  styles.monthChip,
                  {
                    backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                    borderColor: active
                      ? semantic.primary
                      : hasSaved
                      ? semantic.expenseAccent
                      : semantic.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.monthChipText,
                    { color: active ? '#FFFFFF' : semantic.textPrimary },
                  ]}
                >
                  {mName.slice(0, 3)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {statusMessage && (
          <View
            style={[
              styles.msgBanner,
              {
                backgroundColor: statusMessage.isError ? semantic.dangerBg : semantic.successBg,
              },
            ]}
          >
            <AlertCircle
              size={14}
              color={statusMessage.isError ? semantic.danger : semantic.success}
            />
            <Text
              style={[
                styles.msgText,
                { color: statusMessage.isError ? semantic.danger : semantic.successText },
              ]}
            >
              {statusMessage.text}
            </Text>
          </View>
        )}

        <View style={styles.twoCol}>
          <View style={{ flex: 1.2 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Budget Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Feb 2026 Budget"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Total Monthly Limit (₹)</Text>
            <TextInput
              value={totalText}
              onChangeText={setTotalText}
              placeholder="e.g. 50000"
              keyboardType="numeric"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: semantic.surfaceSecondary,
                  borderColor: semantic.border,
                  color: semantic.textPrimary,
                  fontFamily: ThemeTypography.fonts.displayBold,
                },
              ]}
            />
          </View>
        </View>

        {/* Rollover + Alert Thresholds */}
        <View style={[styles.switchBox, { backgroundColor: semantic.surfaceSecondary }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: semantic.textPrimary }]}>
              Budget Rollover
            </Text>
            <Text style={[styles.switchSub, { color: semantic.textSecondary }]}>
              Carry unspent balance from previous month into this month
            </Text>
          </View>
          <Switch
            value={rollover}
            onValueChange={setRollover}
            trackColor={{ false: semantic.border, true: semantic.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>
            Alert Thresholds
          </Text>
          <View style={styles.thresholdsRow}>
            {[50, 75, 90, 100].map((pct) => {
              const active = thresholds.includes(pct);
              return (
                <Pressable
                  key={pct}
                  onPress={() => toggleThreshold(pct)}
                  style={[
                    styles.threshChip,
                    {
                      backgroundColor: active ? semantic.warningBg : semantic.surfaceSecondary,
                      borderColor: active ? semantic.warning : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: ThemeTypography.fonts.displayBold,
                      fontSize: 12,
                      color: active ? semantic.warningText : semantic.textMuted,
                    }}
                  >
                    {pct}%
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Category Allocations */}
        <View style={styles.catHeader}>
          <Text style={[styles.sectionHead, { color: semantic.textPrimary }]}>
            Category Limits
          </Text>
          <Text
            style={[
              styles.allocSummary,
              { color: isOverAllocated ? semantic.danger : semantic.textSecondary },
            ]}
          >
            Allocated: {formatCurrencyINR(totalAllocatedPaise, { isPaise: true })} /{' '}
            {formatCurrencyINR(totalPaise, { isPaise: true })}
          </Text>
        </View>

        {isOverAllocated && (
          <View style={[styles.msgBanner, { backgroundColor: semantic.dangerBg }]}>
            <AlertCircle size={14} color={semantic.danger} />
            <Text style={[styles.msgText, { color: semantic.danger }]}>
              Category allocations cannot exceed the total budget.
            </Text>
          </View>
        )}

        <View style={styles.catsGrid}>
          {DEFAULT_BUDGET_CATEGORIES.map((cat) => {
            const color = EXPENSE_CATEGORY_COLORS[cat] || semantic.primary;
            return (
              <View
                key={cat}
                style={[
                  styles.catRow,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <View style={styles.catLeft}>
                  <View style={[styles.catDot, { backgroundColor: color }]} />
                  <Text style={[styles.catName, { color: semantic.textPrimary }]} numberOfLines={1}>
                    {cat}
                  </Text>
                </View>
                <TextInput
                  value={catInputs[cat] || ''}
                  onChangeText={(v) => setCatInputs((prev) => ({ ...prev, [cat]: v }))}
                  placeholder="0"
                  keyboardType="numeric"
                  placeholderTextColor={semantic.textMuted}
                  style={[
                    styles.catInput,
                    { backgroundColor: semantic.surface, borderColor: semantic.border, color: semantic.textPrimary },
                  ]}
                />
              </View>
            );
          })}
        </View>

        {existingBudget && (
          <Pressable
            onPress={async () => {
              const applied = await onApplyToFutureMonths(year, month, 6);
              setStatusMessage({
                text: `Applied this budget template to the next ${applied} months.`,
                isError: false,
              });
            }}
            style={[
              styles.futureBtn,
              { backgroundColor: semantic.eventPastel, borderColor: `${semantic.secondary}35` },
            ]}
          >
            <CalendarClock size={14} color={semantic.secondary} />
            <Text style={[styles.futureBtnText, { color: semantic.secondary }]}>
              Apply This Budget to Next 6 Months
            </Text>
          </Pressable>
        )}
      </View>
    </ResponsiveModal>
  );
};

const styles = StyleSheet.create({
  body: { gap: 13 },
  ymHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  yearStepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearLabel: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 16 },
  helperPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  helperPillText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11.5 },
  monthsRow: { gap: 6 },
  monthChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  monthChipText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  msgBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  msgText: { flex: 1, fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  twoCol: { flexDirection: 'row', gap: 10 },
  label: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5, marginBottom: 4 },
  input: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
  },
  switchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
  },
  switchTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13 },
  switchSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11.5 },
  thresholdsRow: { flexDirection: 'row', gap: 8 },
  threshChip: {
    flex: 1,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionHead: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14 },
  allocSummary: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5 },
  catsGrid: { gap: 8 },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
    gap: 10,
  },
  catLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  catDot: { width: 9, height: 9, borderRadius: 5 },
  catName: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12.5 },
  catInput: {
    width: 110,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    textAlign: 'right',
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  futureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  futureBtnText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5 },
  footerRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  delBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerBtnText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
});
