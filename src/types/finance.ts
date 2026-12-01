export type TransactionType = 'expense' | 'income' | 'transfer';

export type TransactionStatus = 'completed' | 'pending' | 'unpaid';

export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'last_year'
  | 'all_time'
  | 'month_year'
  | 'custom';

export interface FinancialAccount {
  id: string;
  name: string;
  kind: 'Cash Wallet' | 'Bank Account' | 'UPI Account' | 'Credit Card' | 'Savings Account' | 'Digital Wallet' | string;
  openingBalancePaise: number;
  currency: string;
  color: string;
  icon: string;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBudget {
  id: string;
  name: string;
  year: number;
  month: number; // 1..12 (0 indicates annual summary/target when explicitly used)
  totalPaise: number;
  currency: string;
  rolloverEnabled: boolean;
  alertThresholds: number[]; // e.g. [50, 75, 90, 100]
  createdAt: string;
  updatedAt: string;
}

export interface CategoryBudget {
  id: string;
  budgetId: string;
  category: string;
  limitPaise: number;
  alertThreshold: number;
  updatedAt: string;
}

export type SubscriptionFrequency =
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'biannually'
  | 'annually'
  | 'custom';

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled' | 'archived';

export type SubscriptionKind = 'subscription' | 'bill';

export type AutoRecordMode = 'auto' | 'pending' | 'remind';

export interface SubscriptionItem {
  id: string;
  name: string;
  brandId?: string;
  customIconUri?: string;
  kind: SubscriptionKind;
  category: string;
  amountPaise: number;
  currency: string;
  frequency: SubscriptionFrequency;
  customIntervalDays?: number;
  startDate: string;
  nextBillingDate: string;
  paymentMethod?: string;
  accountId?: string;
  autoRenew: boolean;
  autoRecordMode: AutoRecordMode;
  reminderEnabled: boolean;
  reminderDaysBefore: number;
  notificationId?: string;
  trialEndDate?: string;
  url?: string;
  notes?: string;
  status: SubscriptionStatus;
  lastBilledDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPayment {
  id: string;
  subscriptionId: string;
  occurrenceKey: string;
  amountPaise: number;
  paidDate: string;
  expenseId?: string;
  status: 'paid' | 'pending' | 'skipped';
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetPaise: number;
  savedPaise: number;
  targetDate?: string;
  icon: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  amountPaise: number;
  date: string;
  accountId?: string;
  note?: string;
  createdAt: string;
}

export interface ExpenseFilterState {
  datePreset: DateFilterPreset;
  selectedYear: number;
  selectedMonth: number | 'ALL'; // 1..12 or 'ALL'
  customStartDate?: string;
  customEndDate?: string;
  transactionType: 'all' | TransactionType;
  category: string;
  subcategory: string;
  paymentMethod: string;
  accountId: string;
  minAmount?: number;
  maxAmount?: number;
  recurringOnly: 'all' | 'recurring' | 'one_time';
  status: 'all' | TransactionStatus;
  tag: string;
  providerBrandId: string;
  searchQuery: string;
}

export type ComparisonPreset =
  | 'this_month_vs_last_month'
  | 'selected_month_vs_previous'
  | 'custom_months'
  | 'this_year_vs_last_year'
  | 'this_week_vs_last_week'
  | 'custom_ranges';

export interface ComparisonConfig {
  preset: ComparisonPreset;
  periodAMonth?: number;
  periodAYear?: number;
  periodBMonth?: number;
  periodBYear?: number;
  periodAStart?: string;
  periodAEnd?: string;
  periodBStart?: string;
  periodBEnd?: string;
  matchingDaysOnly: boolean;
}

export type InsightTone = 'positive' | 'warning' | 'danger' | 'info';

export interface FinancialInsight {
  id: string;
  title: string;
  message: string;
  tone: InsightTone;
  metric?: string;
}

export interface BrandCatalogEntry {
  id: string;
  name: string;
  aliases: string[];
  keywords: string[];
  category: string;
  color: string;
  textColor?: string;
  glyph: string; // semantic SVG/symbol identifier rendered offline via BrandIcon
  website?: string;
  defaultAmount?: number;
}

export const toPaise = (rupees: number): number => {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
};

export const fromPaise = (paise: number): number => {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
};

export const formatCurrencyINR = (
  amountOrPaise: number,
  options?: { isPaise?: boolean; decimals?: number; symbol?: string; hidden?: boolean }
): string => {
  const symbol = options?.symbol || '₹';
  if (options?.hidden) return `${symbol}••••`;
  const val = options?.isPaise ? fromPaise(amountOrPaise) : amountOrPaise;
  const decimals = options?.decimals ?? (Math.abs(val % 1) > 0.001 ? 2 : 0);
  const absFormatted = Math.abs(val).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return val < 0 ? `-${symbol}${absFormatted}` : `${symbol}${absFormatted}`;
};
