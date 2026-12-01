import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowDownUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CopyPlus,
  Download,
  Image as ImageIcon,
  Layers,
  Pencil,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { EXPENSE_CATEGORY_COLORS, INCOME_CATEGORY_COLORS } from '../../services/expenseService';
import { FinancialAccount, formatCurrencyINR } from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { BrandIcon } from './BrandIcon';
import { EmptyState } from '../dashboard/EmptyState';
import * as Clipboard from 'expo-clipboard';

export type TransactionSortKey = 'date_desc' | 'amount_desc' | 'amount_asc' | 'category' | 'title';

interface TransactionWorkspaceProps {
  transactions: ExpenseItem[];
  accounts: FinancialAccount[];
  searchQuery: string;
  hideAmounts: boolean;
  isMobile: boolean;
  isTabletPortrait?: boolean;
  onChangeSearch: (q: string) => void;
  onEdit: (tx: ExpenseItem) => void;
  onDelete: (tx: ExpenseItem) => void;
  onDuplicate: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkCategoryChange: (ids: string[], category: string) => void;
  onExportFiltered: (txList: ExpenseItem[]) => void;
  onAddExpense: () => void;
}

const SORT_OPTIONS: Array<{ id: TransactionSortKey; label: string }> = [
  { id: 'date_desc', label: 'Most Recent' },
  { id: 'amount_desc', label: 'Highest Amount' },
  { id: 'amount_asc', label: 'Lowest Amount' },
  { id: 'category', label: 'Category' },
  { id: 'title', label: 'Title A–Z' },
];

export const TransactionWorkspace: React.FC<TransactionWorkspaceProps> = ({
  transactions,
  accounts,
  searchQuery,
  hideAmounts,
  isMobile,
  isTabletPortrait,
  onChangeSearch,
  onEdit,
  onDelete,
  onDuplicate,
  onBulkDelete,
  onBulkCategoryChange,
  onExportFiltered,
  onAddExpense,
}) => {
  const { semantic, isDark } = useTheme();
  const [sortBy, setSortBy] = useState<TransactionSortKey>('date_desc');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCatOpen, setBulkCatOpen] = useState(false);
  const [pageLimit, setPageLimit] = useState(40);

  const sorted = useMemo(() => {
    const arr = [...transactions];
    arr.sort((a, b) => {
      switch (sortBy) {
        case 'amount_desc':
          return b.amount - a.amount;
        case 'amount_asc':
          return a.amount - b.amount;
        case 'category':
          return a.category.localeCompare(b.category);
        case 'title':
          return a.title.localeCompare(b.title);
        case 'date_desc':
        default:
          return `${b.date} ${b.createdAt}`.localeCompare(`${a.date} ${a.createdAt}`);
      }
    });
    return arr;
  }, [sortBy, transactions]);

  const visibleRows = useMemo(() => sorted.slice(0, pageLimit), [pageLimit, sorted]);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const getCatColor = (item: ExpenseItem) => {
    if (item.type === 'income') {
      return INCOME_CATEGORY_COLORS[item.category] || semantic.expenseAccent;
    }
    return EXPENSE_CATEGORY_COLORS[item.category] || semantic.primary;
  };

  const renderStatusPill = (status?: string) => {
    const st = status || 'completed';
    const bg =
      st === 'completed'
        ? semantic.successBg
        : st === 'pending'
        ? semantic.warningBg
        : semantic.dangerBg;
    const fg =
      st === 'completed'
        ? semantic.successText
        : st === 'pending'
        ? semantic.warningText
        : semantic.danger;
    return (
      <View style={[styles.statusPill, { backgroundColor: bg }]}>
        <CheckCircle2 size={11} color={fg} />
        <Text style={[styles.statusPillText, { color: fg }]}>{st}</Text>
      </View>
    );
  };

  // Date grouping for mobile view
  const mobileGroups = useMemo(() => {
    if (!isMobile) return [];
    const map = new Map<string, ExpenseItem[]>();
    visibleRows.forEach((tx) => {
      const list = map.get(tx.date) || [];
      list.push(tx);
      map.set(tx.date, list);
    });
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [isMobile, visibleRows]);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: semantic.surface, borderColor: semantic.border },
        !isDark && ThemeShadows.sm,
      ]}
    >
      {/* Top Toolbar */}
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: semantic.textPrimary }]}>
            Recent Transactions ({sorted.length})
          </Text>
        </View>

        <View style={styles.controlsRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Search size={14} color={semantic.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={onChangeSearch}
              placeholder="Search transactions..."
              placeholderTextColor={semantic.textMuted}
              style={[styles.searchInput, { color: semantic.textPrimary }]}
            />
            {!!searchQuery && (
              <Pressable onPress={() => onChangeSearch('')} hitSlop={8}>
                <X size={13} color={semantic.textMuted} />
              </Pressable>
            )}
          </View>

          <View style={{ position: 'relative', zIndex: 20 }}>
            <Pressable
              onPress={() => setSortMenuOpen((o) => !o)}
              style={[
                styles.ctrlBtn,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <ArrowDownUp size={13} color={semantic.primary} />
              <Text style={[styles.ctrlBtnText, { color: semantic.textPrimary }]}>
                Sort: {SORT_OPTIONS.find((s) => s.id === sortBy)?.label}
              </Text>
              <ChevronDown size={13} color={semantic.textMuted} />
            </Pressable>

            {sortMenuOpen && (
              <View
                style={[
                  styles.sortPop,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                  ThemeShadows.md,
                ]}
              >
                {SORT_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      setSortBy(opt.id);
                      setSortMenuOpen(false);
                    }}
                    style={[
                      styles.sortItem,
                      sortBy === opt.id && { backgroundColor: semantic.taskPastel },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: ThemeTypography.fonts.displaySemiBold,
                        fontSize: 12.5,
                        color: sortBy === opt.id ? semantic.primary : semantic.textPrimary,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <Pressable
            onPress={() => {
              setSelectMode((m) => !m);
              setSelectedIds([]);
            }}
            style={[
              styles.ctrlBtn,
              {
                backgroundColor: selectMode ? semantic.taskPastel : semantic.surfaceSecondary,
                borderColor: selectMode ? semantic.primary : semantic.border,
              },
            ]}
          >
            <Layers size={13} color={selectMode ? semantic.primary : semantic.textSecondary} />
            <Text
              style={[
                styles.ctrlBtnText,
                { color: selectMode ? semantic.primary : semantic.textPrimary },
              ]}
            >
              Select
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onExportFiltered(sorted)}
            style={[
              styles.ctrlBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Download size={13} color={semantic.textSecondary} />
          </Pressable>
        </View>
      </View>

      {/* Bulk Bar */}
      {selectMode && selectedIds.length > 0 && (
        <View
          style={[
            styles.bulkBar,
            { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}40` },
          ]}
        >
          <Text style={[styles.bulkText, { color: semantic.primary }]}>
            {selectedIds.length} selected
          </Text>
          <View style={styles.bulkActions}>
            <Pressable
              onPress={() => setBulkCatOpen((o) => !o)}
              style={[styles.bulkBtn, { backgroundColor: semantic.surface }]}
            >
              <Text style={[styles.bulkBtnText, { color: semantic.textPrimary }]}>
                Change Category
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onBulkDelete(selectedIds);
                setSelectedIds([]);
                setSelectMode(false);
              }}
              style={[styles.bulkBtn, { backgroundColor: semantic.dangerBg }]}
            >
              <Trash2 size={13} color={semantic.danger} />
              <Text style={[styles.bulkBtnText, { color: semantic.danger }]}>Delete</Text>
            </Pressable>
          </View>
        </View>
      )}

      {bulkCatOpen && selectedIds.length > 0 && (
        <View style={[styles.bulkCatsRow, { backgroundColor: semantic.surfaceSecondary }]}>
          {Object.keys(EXPENSE_CATEGORY_COLORS).map((cat) => (
            <Pressable
              key={cat}
              onPress={() => {
                onBulkCategoryChange(selectedIds, cat);
                setBulkCatOpen(false);
                setSelectedIds([]);
                setSelectMode(false);
              }}
              style={[
                styles.bulkCatChip,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
              ]}
            >
              <Text style={{ fontSize: 11.5, color: semantic.textPrimary }}>{cat}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {sorted.length === 0 ? (
        <EmptyState
          icon={<Wallet size={22} color={semantic.primary} />}
          title="No transactions match your filters"
          subtitle="Try clearing active filters or add a new expense or income record."
          actionLabel="Add Expense"
          onAction={onAddExpense}
        />
      ) : isMobile ? (
        <View style={styles.mobileList}>
          {mobileGroups.map((group) => (
            <View key={group.date} style={styles.mobileGroup}>
              <Text style={[styles.mobileDateHead, { color: semantic.textMuted }]}>
                {group.date}
              </Text>
              {group.items.map((item) => {
                const catColor = getCatColor(item);
                const isIncome = item.type === 'income';
                const isTransfer = item.type === 'transfer';

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onEdit(item)}
                    style={[
                      styles.mobileCard,
                      { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                    ]}
                  >
                    <BrandIcon
                      brandId={item.providerBrandId}
                      name={item.title}
                      size={36}
                    />
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text
                        style={[styles.txTitle, { color: semantic.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text style={[styles.mobileMeta, { color: semantic.textSecondary }]} numberOfLines={1}>
                        {item.category}
                        {item.paymentMethod ? ` • ${item.paymentMethod}` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text
                        style={[
                          styles.amtText,
                          {
                            color: isIncome
                              ? semantic.expenseAccent
                              : isTransfer
                              ? semantic.secondary
                              : semantic.textPrimary,
                          },
                        ]}
                      >
                        {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}
                        {formatCurrencyINR(item.amount, { hidden: hideAmounts })}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Pressable onPress={() => onDuplicate(item.id)} hitSlop={8}>
                          <CopyPlus size={13} color={semantic.textMuted} />
                        </Pressable>
                        <Pressable onPress={() => onDelete(item)} hitSlop={8}>
                          <Trash2 size={13} color={semantic.danger} />
                        </Pressable>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ) : (
        <View style={[styles.tableWrap, { borderColor: semantic.border }]}>
          <View
            style={[
              styles.tableHead,
              {
                backgroundColor: semantic.surfaceSecondary,
                borderBottomColor: semantic.border,
              },
            ]}
          >
            {selectMode && <View style={{ width: 24 }} />}
            <Text style={[styles.th, { flex: 2.1, color: semantic.textSecondary }]}>Title</Text>
            <Text style={[styles.th, { flex: 1.25, color: semantic.textSecondary }]}>Category</Text>
            <Text style={[styles.th, { flex: 0.95, color: semantic.textSecondary }]}>Date</Text>
            {!isTabletPortrait && (
              <>
                <Text style={[styles.th, { flex: 1, color: semantic.textSecondary }]}>
                  Payment Method
                </Text>
                <Text style={[styles.th, { flex: 1, color: semantic.textSecondary }]}>Account</Text>
              </>
            )}
            <Text
              style={[
                styles.th,
                { flex: 0.95, textAlign: 'right', color: semantic.textSecondary },
              ]}
            >
              Amount
            </Text>
            {!isTabletPortrait && (
              <Text style={[styles.th, { flex: 0.9, textAlign: 'center', color: semantic.textSecondary }]}>
                Status
              </Text>
            )}
            <Text
              style={[
                styles.th,
                { width: 96, textAlign: 'right', color: semantic.textSecondary },
              ]}
            >
              Actions
            </Text>
          </View>

          {visibleRows.map((item, idx) => {
            const catColor = getCatColor(item);
            const isIncome = item.type === 'income';
            const isTransfer = item.type === 'transfer';
            const isExpanded = expandedId === item.id;
            const isSel = selectedIds.includes(item.id);
            const accName = item.accountId ? accountMap.get(item.accountId)?.name : undefined;

            return (
              <View
                key={item.id}
                style={{
                  borderBottomWidth: idx < visibleRows.length - 1 ? 1 : 0,
                  borderBottomColor: semantic.divider,
                }}
              >
                <Pressable
                  onPress={() =>
                    selectMode
                      ? toggleSelect(item.id)
                      : setExpandedId((cur) => (cur === item.id ? null : item.id))
                  }
                  style={({ pressed }) => [
                    styles.tableRow,
                    {
                      backgroundColor: isSel
                        ? semantic.taskPastel
                        : pressed
                        ? semantic.surfaceSecondary
                        : semantic.surface,
                    },
                  ]}
                >
                  {selectMode && (
                    <View
                      style={[
                        styles.checkBox,
                        {
                          borderColor: isSel ? semantic.primary : semantic.border,
                          backgroundColor: isSel ? semantic.primary : 'transparent',
                        },
                      ]}
                    >
                      {isSel && <Check size={11} color="#FFFFFF" />}
                    </View>
                  )}

                  <View style={[styles.titleCell, { flex: 2.1 }]}>
                    <BrandIcon
                      brandId={item.providerBrandId}
                      name={item.title}
                      size={32}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={[styles.txTitle, { color: semantic.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <View style={styles.subMetaRow}>
                        {!!item.subcategory && (
                          <Text style={[styles.subMetaText, { color: semantic.textMuted }]}>
                            {item.subcategory}
                          </Text>
                        )}
                        {item.isRecurring && (
                          <View style={[styles.tinyTag, { backgroundColor: semantic.taskPastel }]}>
                            <Text style={[styles.tinyTagText, { color: semantic.primary }]}>
                              Recurring
                            </Text>
                          </View>
                        )}
                        {!!item.receiptUri && (
                          <ImageIcon size={11} color={semantic.expenseAccent} />
                        )}
                      </View>
                    </View>
                    {isExpanded ? (
                      <ChevronUp size={14} color={semantic.textMuted} />
                    ) : (
                      <ChevronDown size={14} color={semantic.textMuted} />
                    )}
                  </View>

                  <View style={{ flex: 1.25, alignItems: 'flex-start' }}>
                    <View
                      style={[
                        styles.catPill,
                        { backgroundColor: `${catColor}18`, borderColor: `${catColor}35` },
                      ]}
                    >
                      <View style={[styles.catDot, { backgroundColor: catColor }]} />
                      <Text style={[styles.catPillText, { color: catColor }]} numberOfLines={1}>
                        {item.category}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.cellText, { flex: 0.95, color: semantic.textSecondary }]}>
                    {item.date}
                  </Text>

                  {!isTabletPortrait && (
                    <>
                      <Text
                        style={[styles.cellText, { flex: 1, color: semantic.textSecondary }]}
                        numberOfLines={1}
                      >
                        {item.paymentMethod || 'Card'}
                      </Text>
                      <Text
                        style={[styles.cellText, { flex: 1, color: semantic.textSecondary }]}
                        numberOfLines={1}
                      >
                        {accName || 'Default'}
                      </Text>
                    </>
                  )}

                  <Text
                    style={[
                      styles.amtText,
                      {
                        flex: 0.95,
                        textAlign: 'right',
                        color: isIncome
                          ? semantic.expenseAccent
                          : isTransfer
                          ? semantic.secondary
                          : semantic.textPrimary,
                      },
                    ]}
                  >
                    {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}
                    {formatCurrencyINR(item.amount, { hidden: hideAmounts })}
                  </Text>

                  {!isTabletPortrait && (
                    <View style={{ flex: 0.9, alignItems: 'center' }}>
                      {renderStatusPill(item.status)}
                    </View>
                  )}

                  <View style={styles.rowActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onEdit(item);
                      }}
                      style={[styles.actBtn, { backgroundColor: semantic.surfaceSecondary }]}
                    >
                      <Pencil size={13} color={semantic.textSecondary} />
                    </Pressable>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onDuplicate(item.id);
                      }}
                      style={[styles.actBtn, { backgroundColor: semantic.surfaceSecondary }]}
                    >
                      <CopyPlus size={13} color={semantic.primary} />
                    </Pressable>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onDelete(item);
                      }}
                      style={[styles.actBtn, { backgroundColor: semantic.dangerBg }]}
                    >
                      <Trash2 size={13} color={semantic.danger} />
                    </Pressable>
                  </View>
                </Pressable>

                {isExpanded && (
                  <View
                    style={[
                      styles.expandedBox,
                      { backgroundColor: semantic.surfaceSecondary, borderTopColor: semantic.divider },
                    ]}
                  >
                    <Text style={[styles.expText, { color: semantic.textSecondary }]}>
                      Type: {(item.type || 'expense').toUpperCase()} • Account: {accName || 'Unassigned'}
                      {item.notes ? ` • Notes: ${item.notes}` : ''}
                    </Text>
                    <View style={styles.expMetaRow}>
                      {!!item.transactionId && (
                        <Pressable
                          onPress={() => Clipboard.setStringAsync(item.transactionId!)}
                          style={[styles.expTag, { backgroundColor: semantic.taskPastel }]}
                        >
                          <Copy size={11} color={semantic.primary} />
                          <Text style={{ fontSize: 11, color: semantic.primary }}>
                            Txn: {item.transactionId}
                          </Text>
                        </Pressable>
                      )}
                      {(item.tags || []).map((t) => (
                        <View key={t} style={[styles.expTag, { backgroundColor: semantic.surface }]}>
                          <Text style={{ fontSize: 11, color: semantic.textSecondary }}>#{t}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {sorted.length > pageLimit && (
        <Pressable
          onPress={() => setPageLimit((p) => p + 40)}
          style={[
            styles.loadMoreBtn,
            { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
          ]}
        >
          <Text style={[styles.loadMoreText, { color: semantic.primary }]}>
            Show More ({sorted.length - pageLimit} remaining)
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    flex: 1,
    justifyContent: 'flex-end',
  },
  searchBox: {
    minWidth: 190,
    maxWidth: 300,
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  ctrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  ctrlBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  sortPop: {
    position: 'absolute',
    top: 40,
    right: 0,
    minWidth: 160,
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    zIndex: 40,
  },
  sortItem: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  bulkText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  bulkActions: {
    flexDirection: 'row',
    gap: 8,
  },
  bulkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bulkBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  bulkCatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 10,
    borderRadius: 10,
  },
  bulkCatChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  tableWrap: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  th: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  checkBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  txTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 1,
  },
  subMetaText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
  },
  tinyTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  tinyTagText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 9.5,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: '100%',
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  catPillText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  cellText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12.5,
  },
  amtText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusPillText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  rowActions: {
    width: 96,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 5,
  },
  actBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 6,
  },
  expText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
  },
  expMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  expTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  mobileList: {
    gap: 12,
  },
  mobileGroup: {
    gap: 8,
  },
  mobileDateHead: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
  },
  mobileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  mobileMeta: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
  },
  loadMoreBtn: {
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
  },
});
