import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FileSpreadsheet, FileText } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { MonthlyBudget, SubscriptionItem } from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeTypography } from '../../theme';
import {
  FinancialReportKind,
  buildStatementHTML,
  buildSubscriptionsCSV,
  buildTransactionsCSV,
  exportCSVFile,
  exportPDFReport,
} from '../../services/financialExportService';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const REPORT_TYPES: Array<{ id: FinancialReportKind; label: string; desc: string }> = [
  {
    id: 'monthly_statement',
    label: 'Monthly Financial Statement',
    desc: 'Income, expenses, net cash flow & category summary for selected period',
  },
  {
    id: 'annual_summary',
    label: 'Annual Financial Summary',
    desc: 'Full year overview and category performance',
  },
  {
    id: 'category_report',
    label: 'Category Spending Report',
    desc: 'Detailed category shares & itemized entries',
  },
  {
    id: 'subscription_report',
    label: 'Subscription & Recurring Report',
    desc: 'All active & inactive subscriptions with next due dates',
  },
  {
    id: 'budget_performance',
    label: 'Budget Performance Report',
    desc: 'Comparison against configured monthly target',
  },
];

interface FinancialReportDrawerProps {
  visible: boolean;
  periodLabel: string;
  transactions: ExpenseItem[];
  subscriptions: SubscriptionItem[];
  budget: MonthlyBudget | null;
  onClose: () => void;
}

export const FinancialReportDrawer: React.FC<FinancialReportDrawerProps> = ({
  visible,
  periodLabel,
  transactions,
  subscriptions,
  budget,
  onClose,
}) => {
  const { semantic } = useTheme();
  const [selectedKind, setSelectedKind] = useState<FinancialReportKind>('monthly_statement');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExportCSV = async () => {
    setBusy(true);
    const isSub = selectedKind === 'subscription_report';
    const csv = isSub
      ? buildSubscriptionsCSV(subscriptions)
      : buildTransactionsCSV(transactions);
    const res = await exportCSVFile(
      `agendax_${selectedKind}_${periodLabel.replace(/\s+/g, '_')}.csv`,
      csv
    );
    setFeedback(res.message);
    setBusy(false);
  };

  const handleExportPDF = async () => {
    setBusy(true);
    const meta = REPORT_TYPES.find((r) => r.id === selectedKind);
    const html = buildStatementHTML({
      title: meta?.label || 'Financial Report',
      periodLabel,
      transactions,
      subscriptions,
      budget,
      reportKind: selectedKind,
    });
    const res = await exportPDFReport(
      html,
      `agendax_${selectedKind}_${periodLabel.replace(/\s+/g, '_')}.pdf`
    );
    setFeedback(res.message);
    setBusy(false);
  };

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Local Financial Reports & Export"
      subtitle={`Generate CSV or PDF offline for ${periodLabel} (${transactions.length} matching records)`}
      footer={
        <View style={styles.footerRow}>
          <Pressable
            onPress={handleExportCSV}
            disabled={busy}
            style={[
              styles.btn,
              { backgroundColor: semantic.expensePastel, borderColor: `${semantic.expenseAccent}40`, borderWidth: 1 },
            ]}
          >
            <FileSpreadsheet size={15} color={semantic.expenseAccent} />
            <Text style={[styles.btnTxt, { color: semantic.expenseAccent }]}>Export CSV</Text>
          </Pressable>
          <Pressable
            onPress={handleExportPDF}
            disabled={busy}
            style={[styles.btn, { backgroundColor: semantic.primary }]}
          >
            <FileText size={15} color="#FFFFFF" />
            <Text style={[styles.btnTxt, { color: '#FFFFFF' }]}>Generate PDF</Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.body}>
        {feedback && (
          <View style={[styles.fbBox, { backgroundColor: semantic.successBg }]}>
            <Text style={{ color: semantic.successText, fontSize: 12.5, fontWeight: '600' }}>
              {feedback}
            </Text>
          </View>
        )}

        {REPORT_TYPES.map((rt) => {
          const active = selectedKind === rt.id;
          return (
            <Pressable
              key={rt.id}
              onPress={() => setSelectedKind(rt.id)}
              style={[
                styles.optionCard,
                {
                  backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                  borderColor: active ? semantic.primary : semantic.border,
                },
              ]}
            >
              <Text style={[styles.optTitle, { color: active ? semantic.primary : semantic.textPrimary }]}>
                {rt.label}
              </Text>
              <Text style={[styles.optDesc, { color: semantic.textSecondary }]}>{rt.desc}</Text>
            </Pressable>
          );
        })}
      </View>
    </ResponsiveModal>
  );
};

const styles = StyleSheet.create({
  body: { gap: 10 },
  fbBox: { padding: 10, borderRadius: 10 },
  optionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 3,
  },
  optTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
  optDesc: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12 },
  footerRow: { flexDirection: 'row', gap: 10 },
  btn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13 },
});
