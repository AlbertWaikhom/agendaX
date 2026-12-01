/**
 * Centralized AgendaX Brand & Semantic Module Gradients.
 * Derived from the AgendaX logo palette (#635BDB indigo, #4379DE royal blue, #9B6BE8 purple).
 */
export type GradientTuple = readonly [string, string, ...string[]];

export const BrandGradients = {
  /** Primary AgendaX CTA & active highlight gradient */
  primary: ['#635BDB', '#4379DE'] as GradientTuple,
  /** Extended violet-to-indigo accent gradient */
  violetIndigo: ['#7C5CE6', '#635BDB'] as GradientTuple,
  /** Full tri-stop brand spectrum for hero & badges */
  spectrum: ['#9B6BE8', '#635BDB', '#4379DE'] as GradientTuple,
  /** Deep navy sidebar backdrop gradient (dark slate depth without neon) */
  sidebarSurface: ['#22304C', '#1D2942', '#162035'] as GradientTuple,
  /** Active sidebar navigation pill gradient */
  sidebarActive: ['#6E5CE6', '#4B74DE'] as GradientTuple,
  /** Subtle translucent hover gradient on dark sidebar */
  sidebarHover: ['rgba(124, 92, 230, 0.22)', 'rgba(67, 121, 222, 0.16)'] as GradientTuple,
  /** Subtle border sheen for active sidebar item */
  sidebarBorder: ['rgba(155, 107, 232, 0.55)', 'rgba(96, 165, 250, 0.35)'] as GradientTuple,
  /** Soft light-surface subtle gradient card tint */
  softSurface: ['#FFFFFF', '#F7F9FE'] as GradientTuple,
  /** Soft dark-surface subtle gradient card tint */
  darkSurface: ['#1B263B', '#151F32'] as GradientTuple,
} as const;

export type ModuleGradientKey =
  | 'brand'
  | 'tasks'
  | 'events'
  | 'expenses'
  | 'notes'
  | 'urls'
  | 'alarms'
  | 'reports'
  | 'settings';

export const ModuleTabGradients: Record<ModuleGradientKey, GradientTuple> = {
  brand: ['#635BDB', '#4379DE'],
  tasks: ['#635BDB', '#8B5CF6'],
  events: ['#4379DE', '#38BDF8'],
  expenses: ['#1EA885', '#27BF91'],
  notes: ['#D99B26', '#F5B942'],
  urls: ['#0891B2', '#14B8A6'],
  alarms: ['#E05265', '#EF6575'],
  reports: ['#4379DE', '#635BDB'],
  settings: ['#635BDB', '#9B6BE8'],
};

export const ModuleHoverTints: Record<ModuleGradientKey, { light: string; dark: string }> = {
  brand: { light: 'rgba(99, 91, 219, 0.09)', dark: 'rgba(99, 91, 219, 0.18)' },
  tasks: { light: 'rgba(99, 91, 219, 0.09)', dark: 'rgba(139, 92, 246, 0.18)' },
  events: { light: 'rgba(67, 121, 222, 0.09)', dark: 'rgba(67, 121, 222, 0.18)' },
  expenses: { light: 'rgba(39, 191, 145, 0.11)', dark: 'rgba(39, 191, 145, 0.18)' },
  notes: { light: 'rgba(245, 185, 66, 0.13)', dark: 'rgba(245, 185, 66, 0.18)' },
  urls: { light: 'rgba(14, 165, 233, 0.10)', dark: 'rgba(20, 184, 166, 0.18)' },
  alarms: { light: 'rgba(239, 101, 117, 0.10)', dark: 'rgba(239, 101, 117, 0.18)' },
  reports: { light: 'rgba(67, 121, 222, 0.09)', dark: 'rgba(99, 91, 219, 0.18)' },
  settings: { light: 'rgba(155, 107, 232, 0.09)', dark: 'rgba(155, 107, 232, 0.18)' },
};
