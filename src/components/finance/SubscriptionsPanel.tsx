import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  SubscriptionItem,
  SubscriptionStatus,
  formatCurrencyINR,
} from '../../types/finance';
import { ThemeShadows, ThemeTypography } from '../../theme';
import {
  computeUpcomingPayments,
  getMonthlyEquivalentPaise,
} from '../../services/financialAnalyticsService';
import { BrandIcon } from './BrandIcon';
import { EmptyState } from '../dashboard/EmptyState';

interface SubscriptionsPanelProps {
  subscriptions: SubscriptionItem[];
  hideAmounts: boolean;
  isMobile: boolean;
  onAddNew: () => void;
  onEdit: (sub: SubscriptionItem) => void;
  onUpdateStatus: (sub: SubscriptionItem, status: SubscriptionStatus) => void;
  onDelete: (id: string) => void;
  onMarkPaid: (sub: SubscriptionItem) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const SubscriptionsPanel: React.FC<SubscriptionsPanelProps> = ({
  subscriptions,
  hideAmounts,
  isMobile,
  onAddNew,
  onEdit,
  onUpdateStatus,
  onDelete,
  onMarkPaid,
}) => {
  const { semantic, isDark } = useTheme();
  const [filterKind, setFilterKind] = useState<'all' | 'subscription' | 'bill' | 'inactive'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'calendar'>('cards');
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth()); // 0..11
  const [selectedCalDay, setSelectedCalDay] = useState<string | null>(null);

  const metrics = useMemo(() => computeUpcomingPayments(subscriptions), [subscriptions]);

  const mostExpensive = useMemo(() => {
    const actives = subscriptions.filter((s) => s.status === 'active');
    return actives.reduce<SubscriptionItem | null>(
      (max, cur) =>
        !max || getMonthlyEquivalentPaise(cur) > getMonthlyEquivalentPaise(max) ? cur : max,
      null
    );
  }, [subscriptions]);

  const filtered = useMemo(() => {
    return metrics.upcomingItems
      .concat(
        subscriptions
          .filter((s) => s.status !== 'active')
          .map((s) => ({ ...s, daysUntil: 999, statusLabel: s.status }))
      )
      .filter((s) => {
        if (filterKind === 'subscription') return s.status === 'active' && s.kind === 'subscription';
        if (filterKind === 'bill') return s.status === 'active' && s.kind === 'bill';
        if (filterKind === 'inactive') return s.status !== 'active';
        return s.status === 'active';
      });
  }, [filterKind, metrics.upcomingItems, subscriptions]);

  // Calendar grid days
  const calendarCells = useMemo(() => {
    const firstDow = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateStr?: string }> = [];
    for (let i = 0; i < firstDow; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ day: d, dateStr: `${calYear}-${mStr}-${dStr}` });
    }
    return cells;
  }, [calMonth, calYear]);

  const activeSubsByDate = useMemo(() => {
    const map = new Map<string, SubscriptionItem[]>();
    subscriptions
      .filter((s) => s.status === 'active')
      .forEach((s) => {
        const list = map.get(s.nextBillingDate) || [];
        list.push(s);
        map.set(s.nextBillingDate, list);
      });
    return map;
  }, [subscriptions]);

  return (
    <View style={styles.wrap}>
      {/* KPI Overview Strip */}
      <View style={styles.kpisRow}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
            !isDark && ThemeShadows.sm,
          ]}
        >
          <Text style={[styles.kpiLbl, { color: semantic.textSecondary }]}>Active Subscriptions</Text>
          <Text style={[styles.kpiVal, { color: semantic.primary }]}>{metrics.activeCount}</Text>
          <Text style={[styles.kpiHint, { color: semantic.textMuted }]}>
            {metrics.trialEndingSoonCount} trials ending in 7d
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
            !isDark && ThemeShadows.sm,
          ]}
        >
          <Text style={[styles.kpiLbl, { color: semantic.textSecondary }]}>Monthly Equivalent</Text>
          <Text style={[styles.kpiVal, { color: semantic.secondary }]}>
            {formatCurrencyINR(metrics.monthlyEquivalentPaise, { isPaise: true, hidden: hideAmounts })}
          </Text>
          <Text style={[styles.kpiHint, { color: semantic.textMuted }]}>
            Normalized across cycles
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
            !isDark && ThemeShadows.sm,
          ]}
        >
          <Text style={[styles.kpiLbl, { color: semantic.textSecondary }]}>Est. Annual Cost</Text>
          <Text style={[styles.kpiVal, { color: semantic.danger }]}>
            {formatCurrencyINR(metrics.annualEquivalentPaise, { isPaise: true, hidden: hideAmounts })}
          </Text>
          <Text style={[styles.kpiHint, { color: semantic.textMuted }]}>12-month projection</Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
            !isDark && ThemeShadows.sm,
          ]}
        >
          <Text style={[styles.kpiLbl, { color: semantic.textSecondary }]}>Highest Commitment</Text>
          <Text style={[styles.kpiVal, { color: semantic.textPrimary }]} numberOfLines={1}>
            {mostExpensive ? mostExpensive.name : '—'}
          </Text>
          <Text style={[styles.kpiHint, { color: semantic.textMuted }]}>
            {mostExpensive
              ? `${formatCurrencyINR(getMonthlyEquivalentPaise(mostExpensive), {
                  isPaise: true,
                  hidden: hideAmounts,
                })}/mo eq.`
              : 'None active'}
          </Text>
        </View>
      </View>

      {/* Toolbar */}
      <View
        style={[
          styles.toolbar,
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={styles.filterPills}>
          {(
            [
              { id: 'all', label: 'All Active' },
              { id: 'subscription', label: 'Subscriptions' },
              { id: 'bill', label: 'Recurring Bills' },
              { id: 'inactive', label: 'Paused / Cancelled' },
            ] as const
          ).map((f) => {
            const active = filterKind === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFilterKind(f.id)}
                style={[
                  styles.filterPill,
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
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.rightControls}>
          <View
            style={[
              styles.viewSwitch,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Pressable
              onPress={() => setViewMode('cards')}
              style={[styles.vBtn, viewMode === 'cards' && { backgroundColor: semantic.surface }]}
            >
              <LayoutGrid size={14} color={viewMode === 'cards' ? semantic.primary : semantic.textMuted} />
            </Pressable>
            {!isMobile && (
              <Pressable
                onPress={() => setViewMode('table')}
                style={[styles.vBtn, viewMode === 'table' && { backgroundColor: semantic.surface }]}
              >
                <List size={14} color={viewMode === 'table' ? semantic.primary : semantic.textMuted} />
              </Pressable>
            )}
            <Pressable
              onPress={() => setViewMode('calendar')}
              style={[styles.vBtn, viewMode === 'calendar' && { backgroundColor: semantic.surface }]}
            >
              <Calendar size={14} color={viewMode === 'calendar' ? semantic.primary : semantic.textMuted} />
            </Pressable>
          </View>

          <Pressable
            onPress={onAddNew}
            style={[styles.addSubBtn, { backgroundColor: semantic.primary }]}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.addSubText}>Add Subscription / Bill</Text>
          </Pressable>
        </View>
      </View>

      {/* Main View */}
      {viewMode === 'calendar' ? (
        <View
          style={[
            styles.calCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
            !isDark && ThemeShadows.sm,
          ]}
        >
          <View style={styles.calHeader}>
            <Pressable
              onPress={() => {
                if (calMonth === 0) {
                  setCalYear((y) => y - 1);
                  setCalMonth(11);
                } else setCalMonth((m) => m - 1);
              }}
              style={[styles.calNavBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <ChevronLeft size={16} color={semantic.textPrimary} />
            </Pressable>
            <Text style={[styles.calTitle, { color: semantic.textPrimary }]}>
              {MONTH_NAMES[calMonth]} {calYear} • Billing Calendar
            </Text>
            <Pressable
              onPress={() => {
                if (calMonth === 11) {
                  setCalYear((y) => y + 1);
                  setCalMonth(0);
                } else setCalMonth((m) => m + 1);
              }}
              style={[styles.calNavBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <ChevronRight size={16} color={semantic.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.calGrid}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <Text key={d} style={[styles.calWeekday, { color: semantic.textMuted }]}>
                {d}
              </Text>
            ))}
            {calendarCells.map((cell, idx) => {
              const dues = cell.dateStr ? activeSubsByDate.get(cell.dateStr) || [] : [];
              const selected = cell.dateStr && selectedCalDay === cell.dateStr;
              return (
                <Pressable
                  key={idx}
                  onPress={() => cell.dateStr && setSelectedCalDay(cell.dateStr)}
                  style={[
                    styles.calCell,
                    {
                      backgroundColor: selected
                        ? semantic.taskPastel
                        : cell.day
                        ? semantic.surfaceSecondary
                        : 'transparent',
                      borderColor: selected ? semantic.primary : 'transparent',
                    },
                  ]}
                >
                  {cell.day && (
                    <>
                      <Text style={[styles.calDayNum, { color: semantic.textPrimary }]}>
                        {cell.day}
                      </Text>
                      <View style={styles.calIconsRow}>
                        {dues.slice(0, 2).map((d) => (
                          <BrandIcon key={d.id} brandId={d.brandId} name={d.name} size={18} />
                        ))}
                      </View>
                    </>
                  )}
                </Pressable>
              );
            })}
          </View>

          {selectedCalDay && (
            <View style={[styles.calDetailBox, { backgroundColor: semantic.surfaceSecondary }]}>
              <Text style={[styles.calDetailTitle, { color: semantic.textPrimary }]}>
                Due on {selectedCalDay}
              </Text>
              {(activeSubsByDate.get(selectedCalDay) || []).length === 0 ? (
                <Text style={{ color: semantic.textMuted, fontSize: 12 }}>
                  No subscriptions or bills scheduled for this date.
                </Text>
              ) : (
                (activeSubsByDate.get(selectedCalDay) || []).map((s) => (
                  <Pressable key={s.id} onPress={() => onEdit(s)} style={styles.calDueRow}>
                    <BrandIcon brandId={s.brandId} name={s.name} size={26} />
                    <Text style={{ flex: 1, color: semantic.textPrimary, fontWeight: '600' }}>
                      {s.name}
                    </Text>
                    <Text style={{ color: semantic.primary, fontWeight: '700' }}>
                      {formatCurrencyINR(s.amountPaise, { isPaise: true, hidden: hideAmounts })}
                    </Text>
                  </Pressable>
                ))
              )}
            </View>
          )}
        </View>
      ) : filtered.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
          ]}
        >
          <EmptyState
            icon={<Repeat size={22} color={semantic.primary} />}
            title="No subscriptions or recurring bills yet"
            subtitle="Add Netflix, Spotify, ChatGPT, Rent, Electricity, or Internet to track renewals automatically."
            actionLabel="Add First Subscription"
            onAction={onAddNew}
          />
        </View>
      ) : viewMode === 'table' && !isMobile ? (
        <View
          style={[
            styles.tableWrap,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
            !isDark && ThemeShadows.sm,
          ]}
        >
          <View
            style={[
              styles.tHead,
              { backgroundColor: semantic.surfaceSecondary, borderBottomColor: semantic.border },
            ]}
          >
            <Text style={[styles.th, { flex: 2, color: semantic.textSecondary }]}>Service</Text>
            <Text style={[styles.th, { flex: 1, color: semantic.textSecondary }]}>Cycle</Text>
            <Text style={[styles.th, { flex: 1.1, color: semantic.textSecondary }]}>Next Due</Text>
            <Text style={[styles.th, { flex: 0.9, textAlign: 'right', color: semantic.textSecondary }]}>
              Amount
            </Text>
            <Text style={[styles.th, { width: 132, textAlign: 'right', color: semantic.textSecondary }]}>
              Actions
            </Text>
          </View>
          {filtered.map((sub, idx) => (
            <Pressable
              key={sub.id}
              onPress={() => onEdit(sub)}
              style={[
                styles.tRow,
                idx < filtered.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: semantic.divider,
                },
              ]}
            >
              <View style={[styles.svcCell, { flex: 2 }]}>
                <BrandIcon
                  brandId={sub.brandId}
                  name={sub.name}
                  customIconUri={sub.customIconUri}
                  size={32}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.subTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                    {sub.name}
                  </Text>
                  <Text style={[styles.subMeta, { color: semantic.textMuted }]}>
                    {sub.category} • {sub.paymentMethod || 'UPI'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.cellTxt, { flex: 1, color: semantic.textSecondary }]}>
                {sub.frequency}
              </Text>
              <Text style={[styles.cellTxt, { flex: 1.1, color: semantic.textPrimary }]}>
                {sub.nextBillingDate}
              </Text>
              <Text
                style={[
                  styles.cellAmt,
                  { flex: 0.9, textAlign: 'right', color: semantic.textPrimary },
                ]}
              >
                {formatCurrencyINR(sub.amountPaise, { isPaise: true, hidden: hideAmounts })}
              </Text>
              <View style={styles.tActions}>
                <Pressable
                  onPress={() => onMarkPaid(sub)}
                  style={[styles.iconSm, { backgroundColor: semantic.expensePastel }]}
                >
                  <Check size={13} color={semantic.expenseAccent} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    onUpdateStatus(sub, sub.status === 'paused' ? 'active' : 'paused')
                  }
                  style={[styles.iconSm, { backgroundColor: semantic.surfaceSecondary }]}
                >
                  {sub.status === 'paused' ? (
                    <Play size={13} color={semantic.primary} />
                  ) : (
                    <Pause size={13} color={semantic.warningText} />
                  )}
                </Pressable>
                <Pressable
                  onPress={() => onEdit(sub)}
                  style={[styles.iconSm, { backgroundColor: semantic.surfaceSecondary }]}
                >
                  <Pencil size={13} color={semantic.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() => onDelete(sub.id)}
                  style={[styles.iconSm, { backgroundColor: semantic.dangerBg }]}
                >
                  <Trash2 size={13} color={semantic.danger} />
                </Pressable>
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={styles.cardsGrid}>
          {filtered.map((sub) => {
            const isPaused = sub.status === 'paused';
            const isCancelled = sub.status === 'cancelled' || sub.status === 'archived';
            return (
              <Pressable
                key={sub.id}
                onPress={() => onEdit(sub)}
                style={[
                  styles.subCard,
                  !isMobile && styles.subCardHalf,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                  !isDark && ThemeShadows.sm,
                ]}
              >
                <View style={styles.subCardTop}>
                  <BrandIcon
                    brandId={sub.brandId}
                    name={sub.name}
                    customIconUri={sub.customIconUri}
                    size={42}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.subTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                      {sub.name}
                    </Text>
                    <Text style={[styles.subMeta, { color: semantic.textSecondary }]}>
                      {sub.kind === 'bill' ? 'Recurring Bill' : 'Subscription'} • {sub.frequency}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.cardAmt, { color: semantic.textPrimary }]}>
                      {formatCurrencyINR(sub.amountPaise, { isPaise: true, hidden: hideAmounts })}
                    </Text>
                    <View
                      style={[
                        styles.statusChip,
                        {
                          backgroundColor: isCancelled
                            ? semantic.dangerBg
                            : isPaused
                            ? semantic.warningBg
                            : semantic.successBg,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontFamily: ThemeTypography.fonts.displayBold,
                          color: isCancelled
                            ? semantic.danger
                            : isPaused
                            ? semantic.warningText
                            : semantic.successText,
                          textTransform: 'capitalize',
                        }}
                      >
                        {sub.status}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.subCardFoot, { borderTopColor: semantic.divider }]}>
                  <Text style={[styles.dueMeta, { color: semantic.textSecondary }]}>
                    Next: {sub.nextBillingDate}{' '}
                    {sub.status === 'active'
                      ? `(${sub.daysUntil === 0 ? 'Today' : `${sub.daysUntil}d`})`
                      : ''}
                  </Text>
                  <View style={styles.cardActRow}>
                    {sub.status === 'active' && (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          onMarkPaid(sub);
                        }}
                        style={[styles.payPill, { backgroundColor: semantic.expensePastel }]}
                      >
                        <Check size={12} color={semantic.expenseAccent} />
                        <Text style={[styles.payPillTxt, { color: semantic.expenseAccent }]}>
                          Record Paid
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onUpdateStatus(sub, sub.status === 'paused' ? 'active' : 'paused');
                      }}
                      style={[styles.iconSm, { backgroundColor: semantic.surfaceSecondary }]}
                    >
                      {sub.status === 'paused' ? (
                        <Play size={13} color={semantic.primary} />
                      ) : (
                        <Pause size={13} color={semantic.warningText} />
                      )}
                    </Pressable>
                    {sub.status !== 'cancelled' && (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          onUpdateStatus(sub, 'cancelled');
                        }}
                        style={[styles.iconSm, { backgroundColor: semantic.surfaceSecondary }]}
                      >
                        <XCircle size={13} color={semantic.textMuted} />
                      </Pressable>
                    )}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onDelete(sub.id);
                      }}
                      style={[styles.iconSm, { backgroundColor: semantic.dangerBg }]}
                    >
                      <Trash2 size={13} color={semantic.danger} />
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  kpisRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: {
    flex: 1,
    minWidth: 165,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  kpiLbl: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  kpiVal: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 20 },
  kpiHint: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  filterPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 9, borderWidth: 1 },
  rightControls: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  viewSwitch: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  vBtn: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  addSubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  addSubText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5, color: '#FFFFFF' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24 },
  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  subCard: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  subCardHalf: { width: '48.8%', minWidth: 280, flexGrow: 1 },
  subCardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  subTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14.5 },
  subMeta: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12, textTransform: 'capitalize' },
  cardAmt: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 16 },
  statusChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, marginTop: 3 },
  subCardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
    flexWrap: 'wrap',
  },
  dueMeta: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12 },
  cardActRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  payPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 26,
    borderRadius: 7,
  },
  payPillTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11 },
  iconSm: { width: 26, height: 26, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  tableWrap: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  tHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  th: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11.5 },
  tRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, gap: 10 },
  svcCell: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  cellTxt: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12.5, textTransform: 'capitalize' },
  cellAmt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
  tActions: { width: 132, flexDirection: 'row', justifyContent: 'flex-end', gap: 5 },
  calCard: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  calHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calNavBtn: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  calTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 15 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  calWeekday: {
    width: '13.6%',
    textAlign: 'center',
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
    marginBottom: 4,
  },
  calCell: {
    width: '13.6%',
    minHeight: 54,
    borderRadius: 10,
    borderWidth: 1,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calDayNum: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5 },
  calIconsRow: { flexDirection: 'row', gap: 2 },
  calDetailBox: { borderRadius: 12, padding: 12, gap: 8 },
  calDetailTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13 },
  calDueRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
