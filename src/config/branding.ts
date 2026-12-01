export const BRANDING = {
  appName: 'AgendaX',
  tagline: 'Plan. Organize. Track.',
  version: '1.04',
  description:
    'Your all-in-one productivity workspace to organize tasks, events, finances, and notes — 100% private and offline.',
  assets: {
    symbol: require('../../assets/icon.png'),
    fullLogo: require('../../assets/product-logo.png'),
    compactLogo: require('../../assets/product-logo-1.png'),
    favicon: require('../../assets/favicon.png'),
    splash: require('../../assets/splash-icon.png'),
  },
  colors: {
    primary: '#635BDB',
    secondary: '#4379DE',
    lavender: '#9B6BE8',
    sidebar: '#202D48',
    background: '#F0F4FA',
    surface: '#FFFFFF',
    textPrimary: '#172033',
    textSecondary: '#68758B',
    emerald: '#27BF91',
    amber: '#F5B942',
    coral: '#EF6575',
  },
} as const;
