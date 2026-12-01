import { FontTokens } from './fonts';

export const ThemeTypography = {
  fonts: {
    displayRegular: FontTokens.regular,
    displayMedium: FontTokens.medium,
    displaySemiBold: FontTokens.semibold,
    displayBold: FontTokens.bold,
    displayExtraBold: FontTokens.bold,
    bodyRegular: FontTokens.regular,
    bodyMedium: FontTokens.medium,
    bodySemiBold: FontTokens.semibold,
    bodyBold: FontTokens.bold,
    mono: FontTokens.mono,
  },
  sizes: {
    xs: 11.5,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 26,
    display: 34,
  },
} as const;

export const ThemeSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const ThemeRadius = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const ThemeShadows = {
  sm: {
    shadowColor: '#172033',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#172033',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 4,
  },
  lg: {
    shadowColor: '#172033',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export const ThemeGradients = {
  primaryBrand: ['#635BDB', '#4379DE'] as const,
  accentPurple: ['#635BDB', '#9B6BE8'] as const,
  successEmerald: ['#27BF91', '#14B8A6'] as const,
  royalBlue: ['#4379DE', '#60A5FA'] as const,
  coralAlarm: ['#EF6575', '#EC4899'] as const,
  sidebarActive: ['rgba(99, 91, 219, 0.92)', 'rgba(67, 121, 222, 0.82)'] as const,
} as const;

export const ThemeAnimations = {
  fast: 180,
  normal: 260,
  entrance: 340,
  stagger: 55,
} as const;
