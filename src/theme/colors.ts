export const Palette = {
  // Brand
  indigo: '#635BDB',
  indigoLight: '#EEF0FF',
  indigoSoft: '#E0E3FF',
  royalBlue: '#4379DE',
  blueLight: '#EBF2FE',
  purple: '#9B6BE8',
  purpleLight: '#F3EEFE',

  // Neutrals & Surfaces (Light Workspace)
  appBackground: '#F0F4FA',
  surface: '#FFFFFF',
  surfaceSecondary: '#F7F9FD',
  surfaceMuted: '#E8EEF7',
  sidebarNavy: '#202D48',
  sidebarNavyMid: '#1C2841',
  sidebarNavyDark: '#162035',
  sidebarHover: 'rgba(124, 92, 230, 0.16)',
  sidebarHoverBorder: 'rgba(155, 107, 232, 0.28)',
  sidebarActiveBg: 'rgba(99, 91, 219, 0.28)',

  // Text
  textPrimary: '#172033',
  textSecondary: '#68758B',
  textMuted: '#94A3B8',
  border: '#DFE6F0',
  divider: '#E8EEF6',

  // Semantic
  success: '#27BF91',
  successBg: '#E7F9F3',
  successText: '#137C5D',
  warning: '#F5B942',
  warningBg: '#FEF6E4',
  warningText: '#9A6B0B',
  danger: '#EF6575',
  dangerBg: '#FDECEF',
  dangerText: '#B42336',
  highlight: '#EDF875',

  // Functional Domain Accents
  cyan: '#0EA5E9',
  teal: '#14B8A6',
  tealBg: '#E6FAF8',
  coral: '#F97362',
  coralBg: '#FFF0ED',
  pink: '#EC4899',
  pinkBg: '#FCECF4',
  amberBg: '#FEF5E3',
} as const;

export const FunctionalAccents = {
  tasks: {
    primary: Palette.indigo,
    secondary: Palette.purple,
    pastelBg: '#EEF0FF',
    pastelBorder: '#D5D9FF',
  },
  events: {
    primary: Palette.royalBlue,
    secondary: '#60A5FA',
    pastelBg: '#EAF2FF',
    pastelBorder: '#CBE0FF',
  },
  expenses: {
    primary: Palette.success,
    secondary: Palette.teal,
    pastelBg: '#E6F9F3',
    pastelBorder: '#BFEFE0',
  },
  urls: {
    primary: '#0891B2',
    secondary: Palette.teal,
    pastelBg: '#E6F7FA',
    pastelBorder: '#BBEAF2',
  },
  notes: {
    primary: '#D99B26',
    secondary: Palette.purple,
    pastelBg: '#FEF7E6',
    pastelBorder: '#FBE5B0',
  },
  alarms: {
    primary: Palette.danger,
    secondary: Palette.pink,
    pastelBg: '#FDECEF',
    pastelBorder: '#FAC8D0',
  },
  analytics: {
    primary: Palette.royalBlue,
    secondary: Palette.purple,
    pastelBg: '#EEF2FF',
    pastelBorder: '#D6DDFE',
  },
} as const;
