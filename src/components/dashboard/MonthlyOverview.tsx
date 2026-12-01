import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart3, CalendarDays, Check, Landmark, Minus, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ExpenseService } from '../../services/expenseService';
import { ThemeTypography } from '../../theme';
import { EventItem, ExpenseItem, TaskItem } from '../../types';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { CountUpText } from '../planora/CountUpText';

interface MonthlyOverviewProps {
  tasks: TaskItem[];
  events: EventItem[];
  expenses: ExpenseItem[];
  currencySymbol?: string;
  compact?: boolean;
  delay?: number;
}

function getPreviousMonthKey(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function calcDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export const MonthlyOverview: React.FC<MonthlyOverviewProps> = React.memo(
  ({ tasks, events, expenses, currencySymbol = '₹', compact = false, delay = 270 }) => {
    const { semantic } = useTheme();
    const now = new Date();
    const curMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevMonthKey = getPreviousMonthKey(curMonthKey);

    const metrics = useMemo(() => {
      const curTasksCompleted = tasks.filter(
        (t) =>
          t.completed &&
          ((t.completedAt && t.completedAt.startsWith(curMonthKey)) ||
            t.dueDate.startsWith(curMonthKey))
      ).length;
      const prevTasksCompleted = tasks.filter(
        (t) =>
          t.completed &&
          ((t.completedAt && t.completedAt.startsWith(prevMonthKey)) ||
            t.dueDate.startsWith(prevMonthKey))
      ).length;

      const curEvents = events.filter((e) => e.date.startsWith(curMonthKey)).length;
      const prevEvents = events.filter((e) => e.date.startsWith(prevMonthKey)).length;

      const curSpend = ExpenseService.getMonthlyTotal(expenses, curMonthKey);
      const prevSpend = ExpenseService.getMonthlyTotal(expenses, prevMonthKey);

      return {
        tasksCompleted: curTasksCompleted,
        tasksDelta: calcDeltaPct(curTasksCompleted, prevTasksCompleted),
        eventsCount: curEvents,
        eventsDelta: calcDeltaPct(curEvents, prevEvents),
        totalSpend: Math.round(curSpend),
        spendDelta: calcDeltaPct(curSpend, prevSpend),
      };
    }, [curMonthKey, events, expenses, prevMonthKey, tasks]);

    const renderDelta = (delta: number | null, neutralSpending = false) => {
      if (delta === null) {
        return (
          <View style={styles.deltaRow}>
            <Minus size={11} color={semantic.textMuted} />
            <Text style={[styles.deltaText, { color: semantic.textMuted }]}>This month</Text>
          </View>
        );
      }

      const isUp = delta >= 0;
      const color = neutralSpending
        ? isUp
          ? semantic.warningText
          : semantic.textSecondary
        : isUp
          ? semantic.successText
          : semantic.dangerText;

      return (
        <View style={styles.deltaRow}>
          {isUp ? <TrendingUp size={12} color={color} /> : <TrendingDown size={12} color={color} />}
          <Text style={[styles.deltaText, { color }]}>
            {`${delta > 0 ? '+' : ''}${delta}%`}
          </Text>
        </View>
      );
    };

    return (
      <AnimatedContainer delay={delay} compact={compact}>
        <View style={styles.headerRow}>
          <View style={[styles.iconBox, { backgroundColor: semantic.analyticsPastel }]}>
            <BarChart3 size={16} color={semantic.analyticsAccent} strokeWidth={2.2} />
          </View>
          <Text style={[styles.title, { color: semantic.textPrimary }]}>This Month Overview</Text>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCol}>
            <View style={styles.metricTop}>
              <Check size={16} color={semantic.success} strokeWidth={2.5} />
              <CountUpText
                value={metrics.tasksCompleted}
                style={[styles.metricVal, { color: semantic.textPrimary }]}
              />
            </View>
            <Text style={[styles.metricLabel, { color: semantic.textSecondary }]}>Tasks Done</Text>
            {renderDelta(metrics.tasksDelta)}
          </View>

          <View style={[styles.divider, { backgroundColor: semantic.divider }]} />

          <View style={styles.metricCol}>
            <View style={styles.metricTop}>
              <CalendarDays size={16} color={semantic.eventAccent} strokeWidth={2.2} />
              <CountUpText
                value={metrics.eventsCount}
                style={[styles.metricVal, { color: semantic.textPrimary }]}
              />
            </View>
            <Text style={[styles.metricLabel, { color: semantic.textSecondary }]}>Events</Text>
            {renderDelta(metrics.eventsDelta)}
          </View>

          <View style={[styles.divider, { backgroundColor: semantic.divider }]} />

          <View style={styles.metricCol}>
            <View style={styles.metricTop}>
              <Landmark size={16} color={semantic.warning} strokeWidth={2.2} />
              <CountUpText
                value={metrics.totalSpend}
                prefix={currencySymbol}
                style={[styles.metricVal, { color: semantic.textPrimary }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              />
            </View>
            <Text style={[styles.metricLabel, { color: semantic.textSecondary }]}>Total Spend</Text>
            {renderDelta(metrics.spendDelta, true)}
          </View>
        </View>
      </AnimatedContainer>
    );
  }
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 14,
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
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  metricVal: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 18,
    flexShrink: 1,
  },
  metricLabel: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  deltaText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  divider: {
    width: 1,
    height: 44,
  },
});
