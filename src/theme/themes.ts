import { Palette, FunctionalAccents } from './colors';

export interface SemanticTheme {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceSecondary: string;
  surfaceMuted: string;
  sidebar: string;
  sidebarDark: string;
  sidebarText: string;
  sidebarMuted: string;
  sidebarBorder: string;
  primary: string;
  secondary: string;
  brandAccent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  divider: string;
  success: string;
  successBg: string;
  successText: string;
  warning: string;
  warningBg: string;
  warningText: string;
  danger: string;
  dangerBg: string;
  dangerText: string;
  highlight: string;
  taskAccent: string;
  taskPastel: string;
  eventAccent: string;
  eventPastel: string;
  expenseAccent: string;
  expensePastel: string;
  urlAccent: string;
  urlPastel: string;
  noteAccent: string;
  notePastel: string;
  alarmAccent: string;
  alarmPastel: string;
  analyticsAccent: string;
  analyticsPastel: string;
  tableRowAlt: string;
  headerBg: string;
  overlay: string;
}

export const lightTheme: SemanticTheme = {
  mode: 'light',
  background: Palette.appBackground,
  surface: Palette.surface,
  surfaceSecondary: Palette.surfaceSecondary,
  surfaceMuted: Palette.surfaceMuted,
  sidebar: Palette.sidebarNavy,
  sidebarDark: Palette.sidebarNavyDark,
  sidebarText: '#F8FAFC',
  sidebarMuted: '#9BA9C4',
  sidebarBorder: 'rgba(255, 255, 255, 0.08)',
  primary: Palette.indigo,
  secondary: Palette.royalBlue,
  brandAccent: Palette.purple,
  textPrimary: Palette.textPrimary,
  textSecondary: Palette.textSecondary,
  textMuted: Palette.textMuted,
  border: Palette.border,
  divider: Palette.divider,
  success: Palette.success,
  successBg: Palette.successBg,
  successText: Palette.successText,
  warning: Palette.warning,
  warningBg: Palette.warningBg,
  warningText: Palette.warningText,
  danger: Palette.danger,
  dangerBg: Palette.dangerBg,
  dangerText: Palette.dangerText,
  highlight: Palette.highlight,
  taskAccent: FunctionalAccents.tasks.primary,
  taskPastel: FunctionalAccents.tasks.pastelBg,
  eventAccent: FunctionalAccents.events.primary,
  eventPastel: FunctionalAccents.events.pastelBg,
  expenseAccent: FunctionalAccents.expenses.primary,
  expensePastel: FunctionalAccents.expenses.pastelBg,
  urlAccent: FunctionalAccents.urls.primary,
  urlPastel: FunctionalAccents.urls.pastelBg,
  noteAccent: FunctionalAccents.notes.primary,
  notePastel: FunctionalAccents.notes.pastelBg,
  alarmAccent: FunctionalAccents.alarms.primary,
  alarmPastel: FunctionalAccents.alarms.pastelBg,
  analyticsAccent: FunctionalAccents.analytics.primary,
  analyticsPastel: FunctionalAccents.analytics.pastelBg,
  tableRowAlt: '#F8FAFD',
  headerBg: '#FFFFFF',
  overlay: 'rgba(23, 32, 51, 0.45)',
};

export const darkTheme: SemanticTheme = {
  mode: 'dark',
  background: '#0D1322',
  surface: '#151E33',
  surfaceSecondary: '#1B2640',
  surfaceMuted: '#222F4D',
  sidebar: '#101829',
  sidebarDark: '#0B111E',
  sidebarText: '#F8FAFC',
  sidebarMuted: '#8D9BB8',
  sidebarBorder: 'rgba(255, 255, 255, 0.08)',
  primary: '#756DF0',
  secondary: '#5B8DEF',
  brandAccent: '#A78BFA',
  textPrimary: '#F1F5F9',
  textSecondary: '#A3B1C6',
  textMuted: '#6D7C96',
  border: 'rgba(255, 255, 255, 0.10)',
  divider: 'rgba(255, 255, 255, 0.07)',
  success: '#27BF91',
  successBg: 'rgba(39, 191, 145, 0.16)',
  successText: '#5FE0B7',
  warning: '#F5B942',
  warningBg: 'rgba(245, 185, 66, 0.16)',
  warningText: '#FAD075',
  danger: '#EF6575',
  dangerBg: 'rgba(239, 101, 117, 0.16)',
  dangerText: '#F898A4',
  highlight: '#EDF875',
  taskAccent: '#818CF8',
  taskPastel: 'rgba(99, 91, 219, 0.16)',
  eventAccent: '#60A5FA',
  eventPastel: 'rgba(67, 121, 222, 0.16)',
  expenseAccent: '#27BF91',
  expensePastel: 'rgba(39, 191, 145, 0.16)',
  urlAccent: '#22D3EE',
  urlPastel: 'rgba(14, 165, 233, 0.16)',
  noteAccent: '#F5B942',
  notePastel: 'rgba(245, 185, 66, 0.15)',
  alarmAccent: '#F472B6',
  alarmPastel: 'rgba(239, 101, 117, 0.16)',
  analyticsAccent: '#818CF8',
  analyticsPastel: 'rgba(67, 121, 222, 0.16)',
  tableRowAlt: 'rgba(255, 255, 255, 0.025)',
  headerBg: '#151E33',
  overlay: 'rgba(5, 8, 18, 0.72)',
};
