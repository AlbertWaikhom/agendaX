import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Activity, CheckCircle2, FolderKanban } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { TaskService } from '../../services/taskService';
import { ExpenseService } from '../../services/expenseService';
import { getTodayDateString } from '../../utils';
import { ThemeTypography } from '../../theme';

import { PageHeader } from '../../components/ui/PageHeader';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { AnimatedPage, AnimatedProgressBar } from '../../components/animations';
import { AnimatedContainer } from '../../components/planora/AnimatedContainer';
import { ResponsiveDashboardGrid } from '../../components/dashboard/ResponsiveDashboardGrid';
import { TaskProgressChart } from '../../components/dashboard/TaskProgressChart';
import { MonthlyExpenseChart } from '../../components/dashboard/MonthlyExpenseChart';
import { MonthlyOverview } from '../../components/dashboard/MonthlyOverview';

export const ReportsScreen: React.FC = () => {
  const { semantic } = useTheme();
  const layout = useResponsiveLayout();
  const { tasks, events, expenses, settings, taskActivity, updateSettings } = useWorkspace();

  const activeTasks = useMemo(() => tasks.filter((t) => !t.archived), [tasks]);
  const stats = useMemo(() => TaskService.getStats(activeTasks), [activeTasks]);
  const curMonthKey = getTodayDateString().slice(0, 7);
  const monthlySpend = useMemo(
    () => Math.round(ExpenseService.getMonthlyTotal(expenses, curMonthKey)),
    [curMonthKey, expenses]
  );
  const expenseCategories = useMemo(
    () => ExpenseService.getCategoryBreakdown(expenses, curMonthKey),
    [curMonthKey, expenses]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    activeTasks.forEach((t) => {
      const cat = t.category || 'General';
      const cur = map.get(cat) || { total: 0, done: 0 };
      cur.total += 1;
      if (t.completed) cur.done += 1;
      map.set(cat, cur);
    });
    return Array.from(map.entries()).map(([category, v]) => ({
      category,
      ...v,
      pct: v.total > 0 ? Math.round((v.done / v.total) * 100) : 0,
    }));
  }, [activeTasks]);

  return (
    <AnimatedPage pageKey="Reports" style={[styles.root, { backgroundColor: semantic.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.isMobile ? 14 : 24 },
        ]}
      >
        <View style={styles.stage}>
          <PageHeader
            title="Productivity Reports"
            subtitle="Local analytics calculated directly from your SQLite workspace"
          />

          <ResponsiveDashboardGrid
            isTwoColumn={!layout.isMobile}
            leftFlex={1}
            rightFlex={1.4}
            left={
              <AnimatedContainer fillHeight delay={60}>
                <View style={styles.ringSection}>
                  <ProgressRing
                    percentage={
                      stats.total > 0
                        ? Math.round((stats.totalCompleted / stats.total) * 100)
                        : 0
                    }
                    size={104}
                    color={semantic.primary}
                    label="Overall"
                  />
                  <View style={styles.ringMeta}>
                    <Text style={[styles.cardTitle, { color: semantic.textPrimary }]}>
                      Task Completion
                    </Text>
                    <Text style={[styles.cardSub, { color: semantic.textSecondary }]}>
                      {stats.totalCompleted} completed out of {stats.total} total tasks
                    </Text>
                    <Text style={[styles.cardSub, { color: semantic.dangerText }]}>
                      {stats.overdue} overdue · {stats.inProgress} in progress
                    </Text>
                  </View>
                </View>
              </AnimatedContainer>
            }
            right={
              <MonthlyOverview
                tasks={activeTasks}
                events={events}
                expenses={expenses}
                currencySymbol={settings.currencySymbol || '₹'}
              />
            }
          />

          <ResponsiveDashboardGrid
            isTwoColumn={!layout.isMobile}
            leftFlex={1.1}
            rightFlex={1}
            left={<TaskProgressChart tasks={activeTasks} fillHeight />}
            right={
              <MonthlyExpenseChart
                categories={expenseCategories}
                totalSpent={monthlySpend}
                monthlyBudget={settings.monthlyBudget}
                currencySymbol={settings.currencySymbol || '₹'}
                onSaveBudget={(b) => updateSettings({ monthlyBudget: b })}
                onPressAddExpense={() => {}}
              />
            }
          />

          <ResponsiveDashboardGrid
            isTwoColumn={!layout.isMobile}
            leftFlex={1}
            rightFlex={1}
            left={
              <AnimatedContainer fillHeight delay={160}>
                <View style={styles.headRow}>
                  <FolderKanban size={17} color={semantic.primary} />
                  <Text style={[styles.cardTitle, { color: semantic.textPrimary }]}>
                    Completion by Category
                  </Text>
                </View>
                {categoryBreakdown.length === 0 ? (
                  <Text style={[styles.emptyText, { color: semantic.textMuted }]}>
                    No task categories recorded yet.
                  </Text>
                ) : (
                  <View style={styles.catList}>
                    {categoryBreakdown.map((item) => (
                      <View key={item.category} style={styles.catItem}>
                        <View style={styles.catLabelRow}>
                          <Text style={[styles.catName, { color: semantic.textPrimary }]}>
                            {item.category}
                          </Text>
                          <Text style={[styles.catMeta, { color: semantic.textSecondary }]}>
                            {item.done}/{item.total} ({item.pct}%)
                          </Text>
                        </View>
                        <AnimatedProgressBar progress={item.pct} height={7} />
                      </View>
                    ))}
                  </View>
                )}
              </AnimatedContainer>
            }
            right={
              <AnimatedContainer fillHeight delay={210}>
                <View style={styles.headRow}>
                  <Activity size={17} color={semantic.success} />
                  <Text style={[styles.cardTitle, { color: semantic.textPrimary }]}>
                    Recent Task Activity
                  </Text>
                </View>
                {taskActivity.length === 0 ? (
                  <Text style={[styles.emptyText, { color: semantic.textMuted }]}>
                    Complete, update, or create tasks to record local activity history.
                  </Text>
                ) : (
                  <View style={styles.actList}>
                    {taskActivity.slice(0, 8).map((act) => (
                      <View
                        key={act.id}
                        style={[styles.actRow, { borderBottomColor: semantic.divider }]}
                      >
                        <CheckCircle2 size={14} color={semantic.primary} />
                        <Text
                          style={[styles.actSummary, { color: semantic.textPrimary }]}
                          numberOfLines={1}
                        >
                          {act.summary}
                        </Text>
                        <Text style={[styles.actTime, { color: semantic.textMuted }]}>
                          {act.timestamp.slice(11, 16)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </AnimatedContainer>
            }
          />
        </View>
      </ScrollView>
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 18, paddingBottom: 36 },
  stage: { width: '100%', maxWidth: 1400, alignSelf: 'center', gap: 16 },
  ringSection: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  ringMeta: { flex: 1, gap: 4 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  cardTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 16 },
  cardSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 13 },
  emptyText: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 13, paddingVertical: 12 },
  catList: { gap: 10 },
  catItem: { gap: 4 },
  catLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  catName: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13 },
  catMeta: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  actList: { gap: 6 },
  actRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  actSummary: { flex: 1, fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12.5 },
  actTime: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11 },
});
