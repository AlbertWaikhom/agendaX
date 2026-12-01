import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useSecurity } from '../../context/SecurityContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { FinanceRepository } from '../../database/repositories/financeRepository';
import {
  ComparisonConfig,
  ExpenseFilterState,
  SubscriptionItem,
  SubscriptionStatus,
  TransactionType,
} from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeTypography } from '../../theme';

import {
  computeBudgetForPeriod,
  computeSpendingSeries,
  computeUpcomingPayments,
  createDefaultFilters,
  filterTransactions,
  getExpensePaise,
  resolveDateRange,
} from '../../services/financialAnalyticsService';
import { compareFinancialPeriods } from '../../services/financialComparisonService';
import { generateFinancialInsights } from '../../services/financialInsightsService';
import { buildTransactionsCSV, exportCSVFile } from '../../services/financialExportService';

import { PageLockGuard } from '../../components/security/PageLockGuard';
import { SecuritySettingsModal } from '../../components/security/SecuritySettingsModal';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';
import { SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage } from '../../components/animations';
import { AnimatedEntrance } from '../../components/planora/AnimatedEntrance';

import { ExpensePageHeader } from '../../components/finance/ExpensePageHeader';
import { ExpenseFilterToolbar } from '../../components/finance/ExpenseFilterToolbar';
import { FinancialSummaryRow } from '../../components/finance/FinancialSummaryRow';
import { BudgetAndAnalyticsRow } from '../../components/finance/BudgetAndAnalyticsRow';
import { ComparisonInsightsRow } from '../../components/finance/ComparisonInsightsRow';
import { TransactionWorkspace } from '../../components/finance/TransactionWorkspace';
import { SubscriptionsPanel } from '../../components/finance/SubscriptionsPanel';
import { BudgetsPanel } from '../../components/finance/BudgetsPanel';
import { AccountsPanel, SavingsGoalsPanel } from '../../components/finance/AccountsAndGoalsPanel';
import { TransactionDrawer } from '../../components/finance/TransactionDrawer';
import { BudgetDrawer } from '../../components/finance/BudgetDrawer';
import { SubscriptionDrawer } from '../../components/finance/SubscriptionDrawer';
import { FinancialReportDrawer } from '../../components/finance/FinancialReportDrawer';

type FinanceTabId =
  | 'overview'
  | 'transactions'
  | 'budgets'
  | 'subscriptions'
  | 'accounts'
  | 'goals'
  | 'reports';

export const ExpensesScreen: React.FC = () => {
  const { semantic } = useTheme();
  const layout = useResponsiveLayout();
  const { securitySettings } = useSecurity();
  const {
    expenses,
    accounts,
    budgets,
    categoryBudgets,
    subscriptions,
    savingsGoals,
    savingsContributions,
    hideFinancialAmounts,
    toggleHideFinancialAmounts,
    addExpense,
    updateExpense,
    deleteExpense,
    duplicateExpense,
    bulkDeleteExpenses,
    bulkChangeExpenseCategory,
    saveAccount,
    deleteAccount,
    saveMonthlyBudget,
    deleteMonthlyBudget,
    copyPreviousMonthBudget,
    applyBudgetToFutureMonths,
    saveSubscription,
    deleteSubscription,
    recordSubscriptionPaymentNow,
    saveSavingsGoal,
    deleteSavingsGoal,
    addSavingsContribution,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<FinanceTabId>('overview');
  const [filters, setFilters] = useState<ExpenseFilterState>(createDefaultFilters);
  const [comparisonConfig, setComparisonConfig] = useState<ComparisonConfig>({
    preset: 'selected_month_vs_previous',
    matchingDaysOnly: true,
  });

  // Load persisted finance filter preference safely without overwriting selected month/year defaults
  useEffect(() => {
    FinanceRepository.getPreference<Partial<ExpenseFilterState>>('expense_filters_v1')
      .then((saved) => {
        if (saved && saved.datePreset) {
          setFilters((prev) => ({
            ...prev,
            transactionType: saved.transactionType || 'all',
            category: saved.category || 'All',
            paymentMethod: saved.paymentMethod || 'All',
          }));
        }
      })
      .catch(() => {});
  }, []);

  const updateFilters = (patch: Partial<ExpenseFilterState>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      FinanceRepository.setPreference('expense_filters_v1', {
        datePreset: next.datePreset,
        transactionType: next.transactionType,
        category: next.category,
        paymentMethod: next.paymentMethod,
      }).catch(() => {});
      return next;
    });
  };

  const resetFilters = () => {
    const def = createDefaultFilters();
    setFilters(def);
    FinanceRepository.setPreference('expense_filters_v1', def).catch(() => {});
  };

  // Drawers & Modals state
  const [txDrawerOpen, setTxDrawerOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<ExpenseItem | null>(null);
  const [defaultTxType, setDefaultTxType] = useState<TransactionType>('expense');

  const [budgetDrawerOpen, setBudgetDrawerOpen] = useState(false);
  const [budgetTargetYM, setBudgetTargetYM] = useState<{ year: number; month: number }>({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  });

  const [subDrawerOpen, setSubDrawerOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubscriptionItem | null>(null);

  const [reportDrawerOpen, setReportDrawerOpen] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    icon?: any;
    iconColor?: string;
    buttons: AlertButton[];
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  // Available years & tags
  const availableYears = useMemo(() => {
    const curY = new Date().getFullYear();
    const set = new Set<number>([curY - 1, curY, curY + 1]);
    expenses.forEach((e) => {
      const y = Number(e.date?.slice(0, 4));
      if (y >= 2000 && y <= 2100) set.add(y);
    });
    budgets.forEach((b) => set.add(b.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [budgets, expenses]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach((e) => (e.tags || []).forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [expenses]);

  // Resolved period range (always strictly synchronized with Budget Year/Month!)
  const resolvedRange = useMemo(() => resolveDateRange(filters), [filters]);

  const filteredTransactions = useMemo(
    () => filterTransactions(expenses, filters, resolvedRange),
    [expenses, filters, resolvedRange]
  );

  const totalExpensePaise = useMemo(
    () =>
      filteredTransactions
        .filter((t) => (t.type || 'expense') === 'expense')
        .reduce((s, t) => s + getExpensePaise(t), 0),
    [filteredTransactions]
  );

  const totalIncomePaise = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + getExpensePaise(t), 0),
    [filteredTransactions]
  );

  const netCashFlowPaise = totalIncomePaise - totalExpensePaise;

  // Budget info synced directly to resolvedRange.budgetYear & budgetMonth
  const budgetSummary = useMemo(
    () =>
      computeBudgetForPeriod(
        budgets,
        categoryBudgets,
        resolvedRange.budgetYear,
        resolvedRange.budgetMonth,
        expenses
      ),
    [budgets, categoryBudgets, expenses, resolvedRange.budgetMonth, resolvedRange.budgetYear]
  );

  // Financial comparison engine
  const comparison = useMemo(
    () =>
      compareFinancialPeriods(
        expenses,
        budgets,
        comparisonConfig,
        resolvedRange.budgetYear,
        resolvedRange.budgetMonth
      ),
    [budgets, comparisonConfig, expenses, resolvedRange.budgetMonth, resolvedRange.budgetYear]
  );

  // Upcoming subscriptions & recurring bills
  const upcomingSubs = useMemo(
    () => computeUpcomingPayments(subscriptions),
    [subscriptions]
  );

  // Mini sparklines
  const sparkSeries = useMemo(
    () => computeSpendingSeries(expenses, resolvedRange, 'weekly'),
    [expenses, resolvedRange]
  );

  // Smart offline financial insights
  const insights = useMemo(
    () =>
      generateFinancialInsights({
        periodTransactions: filteredTransactions,
        allTransactions: expenses,
        comparison,
        configuredBudget: budgetSummary.configuredBudget,
        effectiveBudgetPaise: budgetSummary.effectiveBudgetPaise,
        categoryAllocations: budgetSummary.categoryAllocations,
        subscriptions,
        remainingDaysInMonth: resolvedRange.remainingDaysInMonth,
        hideAmounts: hideFinancialAmounts,
      }),
    [
      budgetSummary.categoryAllocations,
      budgetSummary.configuredBudget,
      budgetSummary.effectiveBudgetPaise,
      comparison,
      expenses,
      filteredTransactions,
      hideFinancialAmounts,
      resolvedRange.remainingDaysInMonth,
      subscriptions,
    ]
  );

  const openAddTransaction = (type: TransactionType) => {
    setEditingTx(null);
    setDefaultTxType(type);
    setTxDrawerOpen(true);
  };

  const openBudgetEditor = (targetYear?: number, targetMonth?: number) => {
    setBudgetTargetYM({
      year: targetYear || resolvedRange.budgetYear,
      month:
        targetMonth ||
        (resolvedRange.budgetMonth === 'ALL'
          ? new Date().getMonth() + 1
          : resolvedRange.budgetMonth),
    });
    setBudgetDrawerOpen(true);
  };

  const confirmDeleteTx = (item: ExpenseItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Transaction',
      message: `Remove "${item.title}" (₹${item.amount.toFixed(2)})?`,
      icon: 'trash-outline',
      iconColor: semantic.danger,
      buttons: [
        {
          text: 'Delete',
          style: 'destructive',
          icon: 'trash',
          onPress: () => deleteExpense(item.id),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const handleSaveTransaction = async (payload: any) => {
    if (payload.id && editingTx) {
      await updateExpense({
        ...editingTx,
        ...payload,
      });
    } else {
      await addExpense(payload);
    }
  };

  const handleExportFilteredCSV = async (list: ExpenseItem[]) => {
    const csv = buildTransactionsCSV(list);
    const res = await exportCSVFile(
      `agendax_transactions_${resolvedRange.label.replace(/\s+/g, '_')}.csv`,
      csv
    );
    setAlertConfig({
      visible: true,
      title: res.ok ? 'Export Ready' : 'Export Error',
      message: res.message,
      icon: res.ok ? 'checkmark-circle-outline' : 'alert-circle-outline',
      iconColor: res.ok ? semantic.success : semantic.danger,
      buttons: [{ text: 'OK', style: 'primary' }],
    });
  };

  const handleUpdateSubStatus = async (sub: SubscriptionItem, status: SubscriptionStatus) => {
    await saveSubscription({ ...sub, status });
  };

  const isExpensesLocked = Boolean(
    securitySettings.appLockEnabled && securitySettings.lockedPages.includes('Expenses')
  );

  const tabOptions: Array<{ id: FinanceTabId; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'transactions', label: 'Transactions', count: filteredTransactions.length },
    { id: 'budgets', label: 'Budgets' },
    { id: 'subscriptions', label: 'Subscriptions', count: upcomingSubs.activeCount },
    { id: 'accounts', label: 'Accounts', count: accounts.length },
    { id: 'goals', label: 'Savings Goals', count: savingsGoals.length },
    { id: 'reports', label: 'Reports' },
  ];

  return (
    <AnimatedPage pageKey="Expenses" style={[styles.root, { backgroundColor: semantic.background }]}>
      <PageLockGuard pageId="Expenses" pageTitle="Expense & Budget">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: layout.isMobile ? 14 : 24,
              paddingBottom: layout.isMobile ? 96 : 44,
            },
          ]}
        >
          <View style={styles.stage}>
            {/* 1. Page-Specific Financial Header */}
            <ExpensePageHeader
              subtitle={`Financial tracking & category insights • ${resolvedRange.label}`}
              hideAmounts={hideFinancialAmounts}
              isPageLocked={isExpensesLocked}
              onToggleHideAmounts={toggleHideFinancialAmounts}
              onAddExpense={() => openAddTransaction('expense')}
              onAddIncome={() => openAddTransaction('income')}
              onOpenBudget={() => openBudgetEditor()}
              onOpenExport={() => setReportDrawerOpen(true)}
              onOpenSecurity={() => setSecurityModalOpen(true)}
              compact={layout.isMobile}
            />

            {/* 2. Sub-Tabs for Financial Modules */}
            <AnimatedEntrance delay={45} offsetY={8}>
              <SegmentedControl
                options={tabOptions}
                value={activeTab}
                moduleKey="expenses"
                onChange={(v) => {
                  if (v === 'reports') {
                    setReportDrawerOpen(true);
                  } else {
                    setActiveTab(v as FinanceTabId);
                  }
                }}
                scrollable
              />
            </AnimatedEntrance>

            {/* 3. Comprehensive Filter Toolbar */}
            {(activeTab === 'overview' || activeTab === 'transactions') && (
              <ExpenseFilterToolbar
                filters={filters}
                availableYears={availableYears}
                accounts={accounts}
                availableTags={availableTags}
                comparisonPreset={comparisonConfig.preset}
                periodRangeLabel={resolvedRange.label}
                isMobile={layout.isMobile}
                onChangeFilters={updateFilters}
                onResetFilters={resetFilters}
                onChangeComparisonPreset={(preset) =>
                  setComparisonConfig((prev) => ({ ...prev, preset }))
                }
              />
            )}

            {/* 4. Active Tab Content */}
            {activeTab === 'overview' && (
              <View style={styles.sectionStack}>
                <FinancialSummaryRow
                  totalExpensePaise={totalExpensePaise}
                  totalIncomePaise={totalIncomePaise}
                  budgetPaise={budgetSummary.effectiveBudgetPaise}
                  isBudgetConfigured={budgetSummary.isConfigured}
                  netCashFlowPaise={netCashFlowPaise}
                  upcomingPaise={upcomingSubs.totalUpcomingPaise}
                  upcomingCount={upcomingSubs.upcomingItems.filter((u) => u.daysUntil <= 30).length}
                  expenseDeltaPct={comparison.expenseDiffPct}
                  incomeDeltaPct={comparison.incomeDiffPct}
                  expenseTrendValues={sparkSeries.map((s) => s.expensePaise)}
                  incomeTrendValues={sparkSeries.map((s) => s.incomePaise)}
                  hideAmounts={hideFinancialAmounts}
                  isMobile={layout.isMobile}
                  onEditBudget={() => openBudgetEditor()}
                  onPressUpcoming={() => setActiveTab('subscriptions')}
                />

                <BudgetAndAnalyticsRow
                  periodLabel={resolvedRange.label}
                  range={resolvedRange}
                  budget={budgetSummary.configuredBudget}
                  effectiveBudgetPaise={budgetSummary.effectiveBudgetPaise}
                  rolloverBonusPaise={budgetSummary.rolloverBonusPaise}
                  isBudgetConfigured={budgetSummary.isConfigured}
                  totalExpensePaise={totalExpensePaise}
                  allTransactions={expenses}
                  periodTransactions={filteredTransactions}
                  selectedCategoryFilter={filters.category}
                  hideAmounts={hideFinancialAmounts}
                  isMobile={layout.isMobile}
                  isTabletPortrait={layout.tier === 'tablet-portrait'}
                  onSelectCategoryFilter={(cat) => updateFilters({ category: cat })}
                  onEditBudget={() => openBudgetEditor()}
                  onOpenCategoryLimits={() => openBudgetEditor()}
                  onCopyPreviousBudget={
                    resolvedRange.budgetMonth !== 'ALL'
                      ? async () => {
                          await copyPreviousMonthBudget(
                            resolvedRange.budgetYear,
                            resolvedRange.budgetMonth as number
                          );
                        }
                      : undefined
                  }
                />

                <ComparisonInsightsRow
                  comparison={comparison}
                  comparisonConfig={comparisonConfig}
                  upcomingSubscriptions={upcomingSubs.upcomingItems}
                  insights={insights}
                  hideAmounts={hideFinancialAmounts}
                  isMobile={layout.isMobile}
                  isTabletPortrait={layout.tier === 'tablet-portrait'}
                  onChangeComparisonConfig={(patch) =>
                    setComparisonConfig((prev) => ({ ...prev, ...patch }))
                  }
                  onManageSubscriptions={() => setActiveTab('subscriptions')}
                  onMarkSubscriptionPaid={recordSubscriptionPaymentNow}
                />

                <TransactionWorkspace
                  transactions={filteredTransactions}
                  accounts={accounts}
                  searchQuery={filters.searchQuery}
                  hideAmounts={hideFinancialAmounts}
                  isMobile={layout.isMobile}
                  isTabletPortrait={layout.tier === 'tablet-portrait'}
                  onChangeSearch={(q) => updateFilters({ searchQuery: q })}
                  onEdit={(tx) => {
                    setEditingTx(tx);
                    setTxDrawerOpen(true);
                  }}
                  onDelete={confirmDeleteTx}
                  onDuplicate={duplicateExpense}
                  onBulkDelete={bulkDeleteExpenses}
                  onBulkCategoryChange={bulkChangeExpenseCategory}
                  onExportFiltered={handleExportFilteredCSV}
                  onAddExpense={() => openAddTransaction('expense')}
                />
              </View>
            )}

            {activeTab === 'transactions' && (
              <TransactionWorkspace
                transactions={filteredTransactions}
                accounts={accounts}
                searchQuery={filters.searchQuery}
                hideAmounts={hideFinancialAmounts}
                isMobile={layout.isMobile}
                isTabletPortrait={layout.tier === 'tablet-portrait'}
                onChangeSearch={(q) => updateFilters({ searchQuery: q })}
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setTxDrawerOpen(true);
                }}
                onDelete={confirmDeleteTx}
                onDuplicate={duplicateExpense}
                onBulkDelete={bulkDeleteExpenses}
                onBulkCategoryChange={bulkChangeExpenseCategory}
                onExportFiltered={handleExportFilteredCSV}
                onAddExpense={() => openAddTransaction('expense')}
              />
            )}

            {activeTab === 'budgets' && (
              <BudgetsPanel
                year={resolvedRange.budgetYear}
                selectedMonth={
                  resolvedRange.budgetMonth === 'ALL'
                    ? new Date().getMonth() + 1
                    : resolvedRange.budgetMonth
                }
                budgets={budgets}
                categoryBudgets={categoryBudgets}
                transactions={expenses}
                hideAmounts={hideFinancialAmounts}
                onSelectMonthToEdit={(y, m) => openBudgetEditor(y, m)}
              />
            )}

            {activeTab === 'subscriptions' && (
              <SubscriptionsPanel
                subscriptions={subscriptions}
                hideAmounts={hideFinancialAmounts}
                isMobile={layout.isMobile}
                onAddNew={() => {
                  setEditingSub(null);
                  setSubDrawerOpen(true);
                }}
                onEdit={(sub) => {
                  setEditingSub(sub);
                  setSubDrawerOpen(true);
                }}
                onUpdateStatus={handleUpdateSubStatus}
                onDelete={deleteSubscription}
                onMarkPaid={recordSubscriptionPaymentNow}
              />
            )}

            {activeTab === 'accounts' && (
              <AccountsPanel
                accounts={accounts}
                transactions={expenses}
                hideAmounts={hideFinancialAmounts}
                onSaveAccount={saveAccount}
                onDeleteAccount={deleteAccount}
                onOpenTransfer={() => openAddTransaction('transfer')}
              />
            )}

            {activeTab === 'goals' && (
              <SavingsGoalsPanel
                goals={savingsGoals}
                contributions={savingsContributions}
                hideAmounts={hideFinancialAmounts}
                onSaveGoal={saveSavingsGoal}
                onDeleteGoal={deleteSavingsGoal}
                onAddContribution={addSavingsContribution}
              />
            )}
          </View>
        </ScrollView>

        {/* Adaptive Drawers / Bottom Sheets */}
        <TransactionDrawer
          visible={txDrawerOpen}
          initialItem={editingTx}
          initialType={defaultTxType}
          accounts={accounts}
          onClose={() => {
            setTxDrawerOpen(false);
            setEditingTx(null);
          }}
          onSave={handleSaveTransaction}
        />

        <BudgetDrawer
          visible={budgetDrawerOpen}
          initialYear={budgetTargetYM.year}
          initialMonth={budgetTargetYM.month}
          budgets={budgets}
          categoryBudgets={categoryBudgets}
          onClose={() => setBudgetDrawerOpen(false)}
          onSave={saveMonthlyBudget}
          onDelete={deleteMonthlyBudget}
          onCopyPreviousMonth={copyPreviousMonthBudget}
          onApplyToFutureMonths={applyBudgetToFutureMonths}
        />

        <SubscriptionDrawer
          visible={subDrawerOpen}
          initialItem={editingSub}
          accounts={accounts}
          onClose={() => {
            setSubDrawerOpen(false);
            setEditingSub(null);
          }}
          onSave={saveSubscription}
          onDelete={deleteSubscription}
        />

        <FinancialReportDrawer
          visible={reportDrawerOpen}
          periodLabel={resolvedRange.label}
          transactions={filteredTransactions}
          subscriptions={subscriptions}
          budget={budgetSummary.configuredBudget}
          onClose={() => setReportDrawerOpen(false)}
        />

        <SecuritySettingsModal
          visible={securityModalOpen}
          onClose={() => setSecurityModalOpen(false)}
        />

        <CustomAlertModal
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          icon={alertConfig.icon}
          iconColor={alertConfig.iconColor}
          buttons={alertConfig.buttons}
          onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
        />
      </PageLockGuard>
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 18 },
  stage: {
    width: '100%',
    maxWidth: 1380,
    alignSelf: 'center',
    gap: 14,
  },
  sectionStack: {
    gap: 14,
  },
});
