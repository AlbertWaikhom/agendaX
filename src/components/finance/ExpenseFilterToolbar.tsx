import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Calendar,
  ChevronDown,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  ComparisonPreset,
  DateFilterPreset,
  ExpenseFilterState,
  FinancialAccount,
  TransactionStatus,
  TransactionType,
} from '../../types/finance';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { EXPENSE_CATEGORY_COLORS, INCOME_CATEGORY_COLORS } from '../../services/expenseService';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const MONTHS = [
  { id: 'ALL' as const, label: 'All Year' },
  { id: 1, label: 'Jan' },
  { id: 2, label: 'Feb' },
  { id: 3, label: 'Mar' },
  { id: 4, label: 'Apr' },
  { id: 5, label: 'May' },
  { id: 6, label: 'Jun' },
  { id: 7, label: 'Jul' },
  { id: 8, label: 'Aug' },
  { id: 9, label: 'Sep' },
  { id: 10, label: 'Oct' },
  { id: 11, label: 'Nov' },
  { id: 12, label: 'Dec' },
];

const DATE_PRESETS: Array<{ id: DateFilterPreset; label: string }> = [
  { id: 'month_year', label: 'Selected Month' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'this_week', label: 'This Week' },
  { id: 'last_week', label: 'Last Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_3_months', label: 'Last 3 Months' },
  { id: 'last_6_months', label: 'Last 6 Months' },
  { id: 'this_year', label: 'This Year' },
  { id: 'last_year', label: 'Last Year' },
  { id: 'all_time', label: 'All Time' },
  { id: 'custom', label: 'Custom Range' },
];

const PAYMENT_METHODS = ['All', 'Card', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash', 'Digital Wallet'];

interface ExpenseFilterToolbarProps {
  filters: ExpenseFilterState;
  availableYears: number[];
  accounts: FinancialAccount[];
  availableTags: string[];
  comparisonPreset: ComparisonPreset;
  periodRangeLabel: string;
  isMobile?: boolean;
  onChangeFilters: (next: Partial<ExpenseFilterState>) => void;
  onResetFilters: () => void;
  onChangeComparisonPreset: (preset: ComparisonPreset) => void;
}

export const ExpenseFilterToolbar: React.FC<ExpenseFilterToolbarProps> = ({
  filters,
  availableYears,
  accounts,
  availableTags,
  comparisonPreset,
  periodRangeLabel,
  isMobile = false,
  onChangeFilters,
  onResetFilters,
  onChangeComparisonPreset,
}) => {
  const { semantic, isDark } = useTheme();
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const allCategoryNames = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set([
          ...Object.keys(EXPENSE_CATEGORY_COLORS),
          ...Object.keys(INCOME_CATEGORY_COLORS),
        ])
      ),
    ],
    []
  );

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (filters.datePreset !== 'month_year') {
      const pLabel = DATE_PRESETS.find((p) => p.id === filters.datePreset)?.label || filters.datePreset;
      chips.push({
        key: 'datePreset',
        label: pLabel,
        clear: () => onChangeFilters({ datePreset: 'month_year' }),
      });
    }
    if (filters.transactionType !== 'all') {
      chips.push({
        key: 'type',
        label: `Type: ${filters.transactionType}`,
        clear: () => onChangeFilters({ transactionType: 'all' }),
      });
    }
    if (filters.category !== 'All') {
      chips.push({
        key: 'category',
        label: `Category: ${filters.category}`,
        clear: () => onChangeFilters({ category: 'All' }),
      });
    }
    if (filters.accountId !== 'All') {
      const acc = accounts.find((a) => a.id === filters.accountId);
      chips.push({
        key: 'account',
        label: `Account: ${acc?.name || filters.accountId}`,
        clear: () => onChangeFilters({ accountId: 'All' }),
      });
    }
    if (filters.paymentMethod !== 'All') {
      chips.push({
        key: 'method',
        label: `Method: ${filters.paymentMethod}`,
        clear: () => onChangeFilters({ paymentMethod: 'All' }),
      });
    }
    if (filters.recurringOnly !== 'all') {
      chips.push({
        key: 'rec',
        label: filters.recurringOnly === 'recurring' ? 'Recurring Only' : 'One-Time Only',
        clear: () => onChangeFilters({ recurringOnly: 'all' }),
      });
    }
    if (filters.status !== 'all') {
      chips.push({
        key: 'status',
        label: `Status: ${filters.status}`,
        clear: () => onChangeFilters({ status: 'all' }),
      });
    }
    if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
      chips.push({
        key: 'amount',
        label: `₹${filters.minAmount ?? 0} – ${filters.maxAmount !== undefined ? `₹${filters.maxAmount}` : '∞'}`,
        clear: () => onChangeFilters({ minAmount: undefined, maxAmount: undefined }),
      });
    }
    if (filters.tag !== 'All') {
      chips.push({
        key: 'tag',
        label: `#${filters.tag}`,
        clear: () => onChangeFilters({ tag: 'All' }),
      });
    }
    if (filters.subcategory !== 'All') {
      chips.push({
        key: 'subcat',
        label: `Sub: ${filters.subcategory}`,
        clear: () => onChangeFilters({ subcategory: 'All' }),
      });
    }
    return chips;
  }, [accounts, filters, onChangeFilters]);

  const renderAdvancedBody = () => (
    <View style={styles.advBody}>
      <Text style={[styles.advSectionLabel, { color: semantic.textSecondary }]}>Date Range Preset</Text>
      <View style={styles.advChipsWrap}>
        {DATE_PRESETS.map((p) => {
          const active = filters.datePreset === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => onChangeFilters({ datePreset: p.id })}
              style={[
                styles.advChip,
                {
                  backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                  borderColor: active ? semantic.primary : semantic.border,
                },
              ]}
            >
              <Text
                style={[styles.advChipText, { color: active ? '#FFFFFF' : semantic.textPrimary }]}
              >
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filters.datePreset === 'custom' && (
        <View style={styles.twoInputsRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>Start (YYYY-MM-DD)</Text>
            <TextInput
              value={filters.customStartDate || ''}
              onChangeText={(v) => onChangeFilters({ customStartDate: v })}
              placeholder="2026-01-01"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.advInput,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>End (YYYY-MM-DD)</Text>
            <TextInput
              value={filters.customEndDate || ''}
              onChangeText={(v) => onChangeFilters({ customEndDate: v })}
              placeholder="2026-12-31"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.advInput,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>
      )}

      <Text style={[styles.advSectionLabel, { color: semantic.textSecondary }]}>Transaction Type</Text>
      <View style={styles.advChipsWrap}>
        {(['all', 'expense', 'income', 'transfer'] as const).map((t) => {
          const active = filters.transactionType === t;
          return (
            <Pressable
              key={t}
              onPress={() => onChangeFilters({ transactionType: t as 'all' | TransactionType })}
              style={[
                styles.advChip,
                {
                  backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                  borderColor: active ? semantic.primary : semantic.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.advChipText,
                  { color: active ? '#FFFFFF' : semantic.textPrimary, textTransform: 'capitalize' },
                ]}
              >
                {t === 'all' ? 'All Transactions' : t}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.advSectionLabel, { color: semantic.textSecondary }]}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.advHRow}>
        {allCategoryNames.map((cat) => {
          const active = filters.category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => onChangeFilters({ category: cat })}
              style={[
                styles.advChip,
                {
                  backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                  borderColor: active ? semantic.primary : semantic.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.advChipText,
                  { color: active ? semantic.primary : semantic.textPrimary },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={[styles.advSectionLabel, { color: semantic.textSecondary }]}>Account & Method</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.advHRow}>
        <Pressable
          onPress={() => onChangeFilters({ accountId: 'All' })}
          style={[
            styles.advChip,
            {
              backgroundColor: filters.accountId === 'All' ? semantic.eventPastel : semantic.surfaceSecondary,
              borderColor: filters.accountId === 'All' ? semantic.secondary : semantic.border,
            },
          ]}
        >
          <Text
            style={[
              styles.advChipText,
              { color: filters.accountId === 'All' ? semantic.secondary : semantic.textPrimary },
            ]}
          >
            All Accounts
          </Text>
        </Pressable>
        {accounts.map((acc) => {
          const active = filters.accountId === acc.id;
          return (
            <Pressable
              key={acc.id}
              onPress={() => onChangeFilters({ accountId: acc.id })}
              style={[
                styles.advChip,
                {
                  backgroundColor: active ? semantic.eventPastel : semantic.surfaceSecondary,
                  borderColor: active ? semantic.secondary : semantic.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.advChipText,
                  { color: active ? semantic.secondary : semantic.textPrimary },
                ]}
              >
                {acc.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.advHRow}>
        {PAYMENT_METHODS.map((m) => {
          const active = filters.paymentMethod === m;
          return (
            <Pressable
              key={m}
              onPress={() => onChangeFilters({ paymentMethod: m })}
              style={[
                styles.advChip,
                {
                  backgroundColor: active ? semantic.expensePastel : semantic.surfaceSecondary,
                  borderColor: active ? semantic.expenseAccent : semantic.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.advChipText,
                  { color: active ? semantic.expenseAccent : semantic.textPrimary },
                ]}
              >
                {m === 'All' ? 'Any Payment Method' : m}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.twoInputsRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>Min Amount (₹)</Text>
          <TextInput
            value={filters.minAmount !== undefined ? String(filters.minAmount) : ''}
            onChangeText={(v) =>
              onChangeFilters({ minAmount: v.trim() ? Number(v) || 0 : undefined })
            }
            placeholder="0"
            keyboardType="numeric"
            placeholderTextColor={semantic.textMuted}
            style={[
              styles.advInput,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
            ]}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>Max Amount (₹)</Text>
          <TextInput
            value={filters.maxAmount !== undefined ? String(filters.maxAmount) : ''}
            onChangeText={(v) =>
              onChangeFilters({ maxAmount: v.trim() ? Number(v) || undefined : undefined })
            }
            placeholder="No max"
            keyboardType="numeric"
            placeholderTextColor={semantic.textMuted}
            style={[
              styles.advInput,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
            ]}
          />
        </View>
      </View>

      <View style={styles.twoInputsRow}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>Recurrence</Text>
          <View style={styles.advChipsWrap}>
            {(['all', 'recurring', 'one_time'] as const).map((r) => {
              const active = filters.recurringOnly === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => onChangeFilters({ recurringOnly: r })}
                  style={[
                    styles.advChip,
                    {
                      backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.advChipText,
                      { color: active ? '#FFFFFF' : semantic.textPrimary },
                    ]}
                  >
                    {r === 'all' ? 'All' : r === 'recurring' ? 'Recurring' : 'One-Time'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>Payment Status</Text>
          <View style={styles.advChipsWrap}>
            {(['all', 'completed', 'pending', 'unpaid'] as const).map((st) => {
              const active = filters.status === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => onChangeFilters({ status: st as 'all' | TransactionStatus })}
                  style={[
                    styles.advChip,
                    {
                      backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.advChipText,
                      {
                        color: active ? '#FFFFFF' : semantic.textPrimary,
                        textTransform: 'capitalize',
                      },
                    ]}
                  >
                    {st === 'all' ? 'Any' : st}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {availableTags.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={[styles.tinyLabel, { color: semantic.textMuted }]}>Tags</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.advHRow}>
            {['All', ...availableTags].map((tag) => {
              const active = filters.tag === tag;
              return (
                <Pressable
                  key={tag}
                  onPress={() => onChangeFilters({ tag })}
                  style={[
                    styles.advChip,
                    {
                      backgroundColor: active ? semantic.notePastel : semantic.surfaceSecondary,
                      borderColor: active ? semantic.noteAccent : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.advChipText,
                      { color: active ? semantic.noteAccent : semantic.textPrimary },
                    ]}
                  >
                    {tag === 'All' ? 'All Tags' : `#${tag}`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: semantic.surface, borderColor: semantic.border },
        !isDark && ThemeShadows.sm,
      ]}
    >
      {/* Row 1: Year Dropdown + Jan-Dec Pills + Range Preset */}
      <View style={styles.row1}>
        <View style={{ position: 'relative', zIndex: 20 }}>
          <Pressable
            onPress={() => {
              setPresetMenuOpen(false);
              setYearMenuOpen((o) => !o);
            }}
            style={[
              styles.dropdownBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Calendar size={14} color={semantic.primary} />
            <Text style={[styles.dropdownText, { color: semantic.textPrimary }]}>
              {filters.selectedYear}
            </Text>
            <ChevronDown size={14} color={semantic.textMuted} />
          </Pressable>

          {yearMenuOpen && (
            <View
              style={[
                styles.menuPop,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
                ThemeShadows.md,
              ]}
            >
              {availableYears.map((yr) => {
                const active = filters.selectedYear === yr;
                return (
                  <Pressable
                    key={yr}
                    onPress={() => {
                      onChangeFilters({ selectedYear: yr, datePreset: 'month_year' });
                      setYearMenuOpen(false);
                    }}
                    style={[
                      styles.menuItem,
                      active && { backgroundColor: semantic.taskPastel },
                    ]}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: active ? semantic.primary : semantic.textPrimary },
                      ]}
                    >
                      {yr}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1, minWidth: 160 }}
          contentContainerStyle={styles.monthsRow}
        >
          {MONTHS.map((m) => {
            const active =
              filters.datePreset === 'month_year' && filters.selectedMonth === m.id;
            return (
              <Pressable
                key={String(m.id)}
                onPress={() =>
                  onChangeFilters({
                    datePreset: 'month_year',
                    selectedMonth: m.id,
                  })
                }
                style={[
                  styles.monthPill,
                  {
                    backgroundColor: active ? semantic.primary : 'transparent',
                    borderColor: active ? semantic.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.monthText,
                    { color: active ? '#FFFFFF' : semantic.textSecondary },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => {
            setYearMenuOpen(false);
            setPresetMenuOpen((o) => !o);
          }}
          style={[
            styles.dropdownBtn,
            { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
          ]}
        >
          <Calendar size={14} color={semantic.secondary} />
          <Text style={[styles.dropdownText, { color: semantic.textPrimary }]} numberOfLines={1}>
            {periodRangeLabel}
          </Text>
          <ChevronDown size={14} color={semantic.textMuted} />
        </Pressable>
      </View>

      {presetMenuOpen && (
        <View
          style={[
            styles.presetStrip,
            { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
          ]}
        >
          {DATE_PRESETS.map((p) => {
            const active = filters.datePreset === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  onChangeFilters({ datePreset: p.id });
                  if (p.id !== 'custom') setPresetMenuOpen(false);
                  else setAdvancedOpen(true);
                }}
                style={[
                  styles.advChip,
                  {
                    backgroundColor: active ? semantic.primary : semantic.surface,
                    borderColor: active ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.advChipText,
                    { color: active ? '#FFFFFF' : semantic.textPrimary },
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Row 2: Mobile compact Filters OR Tablet/Desktop inline quick selectors + Compare */}
      {isMobile ? (
        <View style={styles.mobileFilterRow}>
          <Pressable
            onPress={() => setAdvancedOpen(true)}
            style={[
              styles.mobileFilterBtn,
              {
                backgroundColor:
                  activeChips.length > 0 ? semantic.taskPastel : semantic.surfaceSecondary,
                borderColor: activeChips.length > 0 ? semantic.primary : semantic.border,
              },
            ]}
          >
            <Filter size={14} color={semantic.primary} />
            <Text style={[styles.mobileFilterBtnText, { color: semantic.primary }]}>
              Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
            </Text>
          </Pressable>

          {activeChips.length > 0 && (
            <Pressable onPress={onResetFilters} style={styles.clearBtn}>
              <RotateCcw size={13} color={semantic.danger} />
              <Text style={[styles.clearText, { color: semantic.danger }]}>Clear</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={[styles.row2, { borderTopColor: semantic.divider }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickSelectsRow}
            style={{ flex: 1 }}
          >
            <Pressable
              onPress={() => setAdvancedOpen((o) => !o)}
              style={[
                styles.filterDropdown,
                {
                  backgroundColor:
                    activeChips.length > 0 ? semantic.taskPastel : semantic.surfaceSecondary,
                  borderColor: activeChips.length > 0 ? semantic.primary : semantic.border,
                },
              ]}
            >
              <SlidersHorizontal size={13} color={semantic.primary} />
              <Text style={[styles.filterText, { color: semantic.primary }]}>
                Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                onChangeFilters({
                  transactionType:
                    filters.transactionType === 'all'
                      ? 'expense'
                      : filters.transactionType === 'expense'
                      ? 'income'
                      : 'all',
                })
              }
              style={[
                styles.filterDropdown,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <Text style={[styles.filterText, { color: semantic.textSecondary }]}>Type:</Text>
              <Text
                style={[
                  styles.filterTextBold,
                  { color: semantic.textPrimary, textTransform: 'capitalize' },
                ]}
              >
                {filters.transactionType === 'all' ? 'All Transactions' : filters.transactionType}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setAdvancedOpen(true)}
              style={[
                styles.filterDropdown,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <Text style={[styles.filterText, { color: semantic.textSecondary }]}>Category:</Text>
              <Text style={[styles.filterTextBold, { color: semantic.textPrimary }]}>
                {filters.category === 'All' ? 'All Categories' : filters.category}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setAdvancedOpen(true)}
              style={[
                styles.filterDropdown,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <Text style={[styles.filterText, { color: semantic.textSecondary }]}>Account:</Text>
              <Text style={[styles.filterTextBold, { color: semantic.textPrimary }]}>
                {filters.accountId === 'All'
                  ? 'All Accounts'
                  : accounts.find((a) => a.id === filters.accountId)?.name || 'Selected'}
              </Text>
            </Pressable>
          </ScrollView>

          <View style={styles.compareStrip}>
            <Text style={[styles.compareLabel, { color: semantic.textMuted }]}>Compare:</Text>
            {(
              [
                { id: 'this_month_vs_last_month', label: 'This vs Last Mo' },
                { id: 'selected_month_vs_previous', label: 'Selected vs Prev' },
                { id: 'this_year_vs_last_year', label: 'Year vs Year' },
              ] as const
            ).map((cp) => {
              const active = comparisonPreset === cp.id;
              return (
                <Pressable
                  key={cp.id}
                  onPress={() => onChangeComparisonPreset(cp.id)}
                  style={[
                    styles.comparePill,
                    {
                      backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.comparePillText,
                      { color: active ? '#FFFFFF' : semantic.textSecondary },
                    ]}
                  >
                    {cp.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Active Filter Chips + Clear All */}
      {activeChips.length > 0 && (
        <View style={styles.activeChipsBar}>
          {activeChips.map((chip) => (
            <Pressable
              key={chip.key}
              onPress={chip.clear}
              style={[
                styles.activeChip,
                { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}35` },
              ]}
            >
              <Text style={[styles.activeChipText, { color: semantic.primary }]}>
                {chip.label}
              </Text>
              <X size={12} color={semantic.primary} />
            </Pressable>
          ))}
          <Pressable onPress={onResetFilters} style={styles.clearBtn}>
            <RotateCcw size={12} color={semantic.danger} />
            <Text style={[styles.clearText, { color: semantic.danger }]}>Clear All Filters</Text>
          </Pressable>
        </View>
      )}

      {/* Advanced Filters Modal / Bottom Sheet */}
      <ResponsiveModal
        visible={advancedOpen}
        onClose={() => setAdvancedOpen(false)}
        title="Advanced Financial Filters"
        subtitle="Combine date presets, categories, accounts, payment methods, amounts & tags"
        footer={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => {
                onResetFilters();
                setAdvancedOpen(false);
              }}
              style={[
                styles.modalFooterBtn,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.modalFooterText, { color: semantic.textPrimary }]}>Reset</Text>
            </Pressable>
            <Pressable
              onPress={() => setAdvancedOpen(false)}
              style={[styles.modalFooterBtn, { backgroundColor: semantic.primary }]}
            >
              <Text style={[styles.modalFooterText, { color: '#FFFFFF' }]}>Apply Filters</Text>
            </Pressable>
          </View>
        }
      >
        {renderAdvancedBody()}
      </ResponsiveModal>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  row1: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  dropdownText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  menuPop: {
    position: 'absolute',
    top: 40,
    left: 0,
    minWidth: 100,
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    zIndex: 50,
  },
  menuItem: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  menuItemText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13,
  },
  monthsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  monthPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  monthText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  presetStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  row2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexWrap: 'wrap',
  },
  quickSelectsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  filterTextBold: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  compareStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  compareLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  comparePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  comparePillText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  mobileFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mobileFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
  },
  mobileFilterBtnText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
  },
  activeChipsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  activeChipText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  advBody: {
    gap: 14,
  },
  advSectionLabel: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  advChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  advHRow: {
    gap: 7,
  },
  advChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  advChipText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  twoInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tinyLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
    marginBottom: 4,
  },
  advInput: {
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
  },
  modalFooterBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalFooterText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
});
