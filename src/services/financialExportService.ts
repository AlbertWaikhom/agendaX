import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { ExpenseItem } from '../types';
import {
  MonthlyBudget,
  SubscriptionItem,
  formatCurrencyINR,
  fromPaise,
} from '../types/finance';
import { computeBreakdownByCategory, getExpensePaise } from './financialAnalyticsService';

export type FinancialReportKind =
  | 'transactions_csv'
  | 'monthly_statement'
  | 'annual_summary'
  | 'category_report'
  | 'subscription_report'
  | 'budget_performance';

function escapeCsvCell(val: string | number | undefined): string {
  const str = val === undefined || val === null ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCSV(transactions: ExpenseItem[]): string {
  const header = [
    'Date',
    'Time',
    'Title',
    'Type',
    'Category',
    'Subcategory',
    'Amount (INR)',
    'Currency',
    'Payment Method',
    'Status',
    'Recurring',
    'Tags',
    'Notes',
    'Transaction ID',
  ].join(',');

  const rows = transactions.map((t) =>
    [
      escapeCsvCell(t.date),
      escapeCsvCell(t.time),
      escapeCsvCell(t.title),
      escapeCsvCell(t.type || 'expense'),
      escapeCsvCell(t.category),
      escapeCsvCell(t.subcategory),
      escapeCsvCell((getExpensePaise(t) / 100).toFixed(2)),
      escapeCsvCell(t.currency || 'INR'),
      escapeCsvCell(t.paymentMethod),
      escapeCsvCell(t.status || 'completed'),
      escapeCsvCell(t.isRecurring ? 'Yes' : 'No'),
      escapeCsvCell((t.tags || []).join('; ')),
      escapeCsvCell(t.notes),
      escapeCsvCell(t.transactionId),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}

export function buildSubscriptionsCSV(subscriptions: SubscriptionItem[]): string {
  const header = [
    'Name',
    'Type',
    'Category',
    'Amount (INR)',
    'Frequency',
    'Next Billing Date',
    'Status',
    'Auto Renew',
    'Mode',
    'Payment Method',
  ].join(',');

  const rows = subscriptions.map((s) =>
    [
      escapeCsvCell(s.name),
      escapeCsvCell(s.kind),
      escapeCsvCell(s.category),
      escapeCsvCell(fromPaise(s.amountPaise).toFixed(2)),
      escapeCsvCell(s.frequency),
      escapeCsvCell(s.nextBillingDate),
      escapeCsvCell(s.status),
      escapeCsvCell(s.autoRenew ? 'Yes' : 'No'),
      escapeCsvCell(s.autoRecordMode),
      escapeCsvCell(s.paymentMethod),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function buildStatementHTML(params: {
  title: string;
  periodLabel: string;
  transactions: ExpenseItem[];
  subscriptions: SubscriptionItem[];
  budget: MonthlyBudget | null;
  reportKind: FinancialReportKind;
}): string {
  const { title, periodLabel, transactions, subscriptions, budget, reportKind } = params;
  const expensesOnly = transactions.filter((t) => (t.type || 'expense') === 'expense');
  const incomeOnly = transactions.filter((t) => t.type === 'income');

  const totalExpensePaise = expensesOnly.reduce((s, t) => s + getExpensePaise(t), 0);
  const totalIncomePaise = incomeOnly.reduce((s, t) => s + getExpensePaise(t), 0);
  const netCashFlowPaise = totalIncomePaise - totalExpensePaise;
  const cats = computeBreakdownByCategory(transactions, 'expense');

  const catRows = cats
    .map(
      (c) => `
      <tr>
        <td>${c.category}</td>
        <td>${c.count}</td>
        <td>${c.percentage}%</td>
        <td style="text-align:right;font-weight:700;">${formatCurrencyINR(c.totalPaise, { isPaise: true })}</td>
      </tr>`
    )
    .join('');

  const txRows = transactions
    .slice(0, 250)
    .map(
      (t) => `
      <tr>
        <td>${t.date}</td>
        <td>${t.title}</td>
        <td>${t.category}</td>
        <td>${t.type || 'expense'}</td>
        <td>${t.paymentMethod || '—'}</td>
        <td style="text-align:right;font-weight:700;color:${
          t.type === 'income' ? '#16A34A' : '#DC2626'
        };">${t.type === 'income' ? '+' : '-'}${formatCurrencyINR(getExpensePaise(t), {
        isPaise: true,
      })}</td>
      </tr>`
    )
    .join('');

  const subRows = subscriptions
    .map(
      (s) => `
      <tr>
        <td>${s.name}</td>
        <td>${s.kind}</td>
        <td>${s.frequency}</td>
        <td>${s.nextBillingDate}</td>
        <td>${s.status}</td>
        <td style="text-align:right;font-weight:700;">${formatCurrencyINR(s.amountPaise, {
        isPaise: true,
      })}</td>
      </tr>`
    )
    .join('');

  return `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #172033; padding: 28px; }
        .header { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #DFE6F0; padding-bottom:14px; margin-bottom:20px; }
        h1 { margin:0; font-size:22px; color:#202D48; }
        .sub { color:#68758B; font-size:13px; margin-top:4px; }
        .kpis { display:flex; gap:12px; margin-bottom:22px; }
        .kpi { flex:1; background:#F0F4FA; padding:12px 14px; border-radius:10px; border:1px solid #DFE6F0; }
        .kpi-label { font-size:11px; color:#68758B; text-transform:uppercase; font-weight:700; }
        .kpi-val { font-size:18px; font-weight:800; margin-top:4px; color:#172033; }
        h2 { font-size:15px; margin:20px 0 8px; color:#202D48; }
        table { width:100%; border-collapse:collapse; font-size:12px; }
        th { text-align:left; padding:8px; background:#F0F4FA; border-bottom:1px solid #DFE6F0; color:#68758B; }
        td { padding:8px; border-bottom:1px solid #EEF2F7; }
        .footer { margin-top:26px; font-size:11px; color:#68758B; text-align:center; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1>AgendaX • ${title}</h1>
          <div class="sub">Period: ${periodLabel} • Report: ${reportKind} • Generated ${new Date().toLocaleDateString()}</div>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi"><div class="kpi-label">Total Expenses</div><div class="kpi-val">${formatCurrencyINR(totalExpensePaise, { isPaise: true })}</div></div>
        <div class="kpi"><div class="kpi-label">Total Income</div><div class="kpi-val">${formatCurrencyINR(totalIncomePaise, { isPaise: true })}</div></div>
        <div class="kpi"><div class="kpi-label">Net Cash Flow</div><div class="kpi-val">${formatCurrencyINR(netCashFlowPaise, { isPaise: true })}</div></div>
        <div class="kpi"><div class="kpi-label">Configured Budget</div><div class="kpi-val">${budget ? formatCurrencyINR(budget.totalPaise, { isPaise: true }) : 'Not set'}</div></div>
      </div>

      ${
        reportKind === 'subscription_report'
          ? `<h2>Subscriptions & Recurring Bills</h2>
             <table><thead><tr><th>Name</th><th>Type</th><th>Cycle</th><th>Next Due</th><th>Status</th><th style="text-align:right">Amount</th></tr></thead><tbody>${subRows}</tbody></table>`
          : `<h2>Category Breakdown</h2>
             <table><thead><tr><th>Category</th><th>Entries</th><th>Share</th><th style="text-align:right">Spend</th></tr></thead><tbody>${catRows || '<tr><td colspan="4">No expenses recorded in period</td></tr>'}</tbody></table>
             <h2>Transactions (${transactions.length})</h2>
             <table><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Type</th><th>Method</th><th style="text-align:right">Amount</th></tr></thead><tbody>${txRows || '<tr><td colspan="6">No transactions in selected period</td></tr>'}</tbody></table>`
      }

      <div class="footer">Generated 100% offline from your local AgendaX SQLite workspace.</div>
    </body>
  </html>
  `;
}

export async function exportCSVFile(filename: string, csvContent: string): Promise<{ ok: boolean; message: string }> {
  try {
    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return { ok: true, message: `Downloaded ${filename}` };
    }

    const file = new File(Paths.cache, filename);
    file.write(csvContent);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/csv',
        dialogTitle: `Share ${filename}`,
      });
    }
    return { ok: true, message: `Exported ${filename}` };
  } catch (e: any) {
    return { ok: false, message: e?.message || 'CSV export failed' };
  }
}

export async function exportPDFReport(html: string, filename: string): Promise<{ ok: boolean; message: string }> {
  try {
    if (Platform.OS === 'web') {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
        setTimeout(() => win.print(), 250);
        return { ok: true, message: 'Opened printable PDF view in new tab' };
      }
      await Print.printAsync({ html });
      return { ok: true, message: 'Opened browser print dialog' };
    }

    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: filename,
      });
    }
    return { ok: true, message: 'PDF statement generated and ready to share' };
  } catch (e: any) {
    return { ok: false, message: e?.message || 'PDF generation failed' };
  }
}
