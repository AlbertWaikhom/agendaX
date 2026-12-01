import { Platform } from 'react-native';
import { ThemeMode } from '../types';
import { FontTokens } from '../theme/fonts';

export interface ThemeColors {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceHighlight: string;
  surfaceSubtle: string;

  glassCard: string;
  glassCardHover: string;
  glassBorder: string;
  glassBorderHighlight: string;
  glassGlow: string;
  glassSpecular: string;
  card: string;
  cardBorder: string;
  cardHover: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryGradientStart: string;
  primaryGradientEnd: string;
  accentBlue: string;
  accentCyan: string;
  accentPurple: string;
  accentPink: string;
  accentOrange: string;
  accentEmerald: string;
  highPriority: string;
  highPriorityBg: string;
  mediumPriority: string;
  mediumPriorityBg: string;
  lowPriority: string;
  lowPriorityBg: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  border: string;
  borderLight: string;
  borderFocus: string;
  divider: string;
  overlay: string;
  modalBackground: string;
  tabBarBackground: string;
}

export const ThemePalettes: Record<Exclude<ThemeMode, 'system'>, ThemeColors> = {
  dark: {
    background: '#0D1322',
    backgroundSecondary: '#121A2E',
    surface: '#151E33',
    surfaceHighlight: '#1D2842',
    surfaceSubtle: '#11182B',

    glassCard: 'rgba(21, 30, 51, 0.92)',
    glassCardHover: 'rgba(27, 38, 64, 0.96)',
    glassBorder: 'rgba(255, 255, 255, 0.10)',
    glassBorderHighlight: 'rgba(117, 109, 240, 0.45)',
    glassGlow: 'rgba(99, 91, 219, 0.14)',
    glassSpecular: 'rgba(255, 255, 255, 0.10)',
    card: '#151E33',
    cardBorder: 'rgba(255, 255, 255, 0.10)',
    cardHover: '#1B2640',

    primary: '#756DF0',
    primaryLight: '#938DF5',
    primaryDark: '#635BDB',
    primaryGradientStart: '#635BDB',
    primaryGradientEnd: '#4379DE',
    accentBlue: '#5B8DEF',
    accentCyan: '#22D3EE',
    accentPurple: '#9B6BE8',
    accentPink: '#EC4899',
    accentOrange: '#F5B942',
    accentEmerald: '#27BF91',

    highPriority: '#EF6575',
    highPriorityBg: 'rgba(239, 101, 117, 0.16)',
    mediumPriority: '#F5B942',
    mediumPriorityBg: 'rgba(245, 185, 66, 0.16)',
    lowPriority: '#27BF91',
    lowPriorityBg: 'rgba(39, 191, 145, 0.16)',

    success: '#27BF91',
    successBg: 'rgba(39, 191, 145, 0.16)',
    warning: '#F5B942',
    warningBg: 'rgba(245, 185, 66, 0.16)',
    error: '#EF6575',
    errorBg: 'rgba(239, 101, 117, 0.16)',
    info: '#4379DE',
    infoBg: 'rgba(67, 121, 222, 0.16)',

    text: '#F1F5F9',
    textSecondary: '#A3B1C6',
    textMuted: '#6D7C96',
    textInverse: '#0D1322',

    border: 'rgba(255, 255, 255, 0.10)',
    borderLight: 'rgba(255, 255, 255, 0.15)',
    borderFocus: '#756DF0',
    divider: 'rgba(255, 255, 255, 0.07)',
    overlay: 'rgba(5, 8, 18, 0.72)',
    modalBackground: '#151E33',
    tabBarBackground: '#101829',
  },

  light: {
    background: '#F0F4FA',
    backgroundSecondary: '#E6ECF6',
    surface: '#FFFFFF',
    surfaceHighlight: '#F7F9FD',
    surfaceSubtle: '#F8FAFD',

    glassCard: '#FFFFFF',
    glassCardHover: '#F8FAFD',
    glassBorder: '#DFE6F0',
    glassBorderHighlight: 'rgba(99, 91, 219, 0.35)',
    glassGlow: 'rgba(99, 91, 219, 0.08)',
    glassSpecular: '#FFFFFF',
    card: '#FFFFFF',
    cardBorder: '#DFE6F0',
    cardHover: '#F7F9FD',

    primary: '#635BDB',
    primaryLight: '#7C75E5',
    primaryDark: '#4F46C8',
    primaryGradientStart: '#635BDB',
    primaryGradientEnd: '#4379DE',
    accentBlue: '#4379DE',
    accentCyan: '#0891B2',
    accentPurple: '#9B6BE8',
    accentPink: '#EC4899',
    accentOrange: '#F5B942',
    accentEmerald: '#27BF91',

    highPriority: '#EF6575',
    highPriorityBg: '#FDECEF',
    mediumPriority: '#F5B942',
    mediumPriorityBg: '#FEF6E4',
    lowPriority: '#27BF91',
    lowPriorityBg: '#E7F9F3',

    success: '#27BF91',
    successBg: '#E7F9F3',
    warning: '#F5B942',
    warningBg: '#FEF6E4',
    error: '#EF6575',
    errorBg: '#FDECEF',
    info: '#4379DE',
    infoBg: '#EAF2FF',

    text: '#172033',
    textSecondary: '#68758B',
    textMuted: '#94A3B8',
    textInverse: '#FFFFFF',

    border: '#DFE6F0',
    borderLight: '#E8EEF6',
    borderFocus: '#635BDB',
    divider: '#E8EEF6',
    overlay: 'rgba(23, 32, 51, 0.45)',
    modalBackground: '#FFFFFF',
    tabBarBackground: '#FFFFFF',
  },

  cyber: {
    background: '#040711',
    backgroundSecondary: '#080E20',
    surface: '#0B132B',
    surfaceHighlight: '#142145',
    surfaceSubtle: '#070D1F',

    glassCard: 'rgba(11, 20, 44, 0.76)',
    glassCardHover: 'rgba(18, 32, 70, 0.9)',
    glassBorder: 'rgba(6, 182, 212, 0.22)',
    glassBorderHighlight: 'rgba(236, 72, 153, 0.55)',
    glassGlow: 'rgba(6, 182, 212, 0.25)',
    glassSpecular: 'rgba(6, 182, 212, 0.2)',
    card: 'rgba(11, 20, 44, 0.76)',
    cardBorder: 'rgba(6, 182, 212, 0.22)',
    cardHover: 'rgba(18, 32, 70, 0.9)',

    primary: '#06B6D4',
    primaryLight: '#22D3EE',
    primaryDark: '#0891B2',
    primaryGradientStart: '#06B6D4',
    primaryGradientEnd: '#EC4899',
    accentBlue: '#38BDF8',
    accentCyan: '#22D3EE',
    accentPurple: '#C084FC',
    accentPink: '#F43F5E',
    accentOrange: '#FB923C',
    accentEmerald: '#34D399',

    highPriority: '#F43F5E',
    highPriorityBg: 'rgba(244, 63, 94, 0.2)',
    mediumPriority: '#FBBF24',
    mediumPriorityBg: 'rgba(251, 191, 36, 0.2)',
    lowPriority: '#34D399',
    lowPriorityBg: 'rgba(52, 211, 153, 0.2)',

    success: '#34D399',
    successBg: 'rgba(52, 211, 153, 0.2)',
    warning: '#FBBF24',
    warningBg: 'rgba(251, 191, 36, 0.2)',
    error: '#F43F5E',
    errorBg: 'rgba(244, 63, 94, 0.2)',
    info: '#38BDF8',
    infoBg: 'rgba(56, 189, 248, 0.2)',

    text: '#F0FDFA',
    textSecondary: '#99F6E4',
    textMuted: '#5EEAD4',
    textInverse: '#040711',

    border: 'rgba(6, 182, 212, 0.18)',
    borderLight: 'rgba(6, 182, 212, 0.3)',
    borderFocus: '#06B6D4',
    divider: 'rgba(6, 182, 212, 0.12)',
    overlay: 'rgba(2, 4, 10, 0.88)',
    modalBackground: '#080F22',
    tabBarBackground: 'rgba(7, 13, 28, 0.92)',
  },

  sunset: {
    background: '#0D0806',
    backgroundSecondary: '#18100C',
    surface: '#20140F',
    surfaceHighlight: '#301F18',
    surfaceSubtle: '#140C08',

    glassCard: 'rgba(32, 20, 15, 0.76)',
    glassCardHover: 'rgba(48, 31, 24, 0.9)',
    glassBorder: 'rgba(249, 115, 22, 0.22)',
    glassBorderHighlight: 'rgba(245, 158, 11, 0.55)',
    glassGlow: 'rgba(249, 115, 22, 0.22)',
    glassSpecular: 'rgba(254, 215, 170, 0.2)',
    card: 'rgba(32, 20, 15, 0.76)',
    cardBorder: 'rgba(249, 115, 22, 0.22)',
    cardHover: 'rgba(48, 31, 24, 0.9)',

    primary: '#F97316',
    primaryLight: '#FB923C',
    primaryDark: '#EA580C',
    primaryGradientStart: '#F97316',
    primaryGradientEnd: '#EF4444',
    accentBlue: '#60A5FA',
    accentCyan: '#38BDF8',
    accentPurple: '#E879F9',
    accentPink: '#FB7185',
    accentOrange: '#F97316',
    accentEmerald: '#34D399',

    highPriority: '#EF4444',
    highPriorityBg: 'rgba(239, 68, 68, 0.2)',
    mediumPriority: '#F59E0B',
    mediumPriorityBg: 'rgba(245, 158, 11, 0.2)',
    lowPriority: '#10B981',
    lowPriorityBg: 'rgba(16, 185, 129, 0.2)',

    success: '#10B981',
    successBg: 'rgba(16, 185, 129, 0.2)',
    warning: '#F59E0B',
    warningBg: 'rgba(245, 158, 11, 0.2)',
    error: '#EF4444',
    errorBg: 'rgba(239, 68, 68, 0.2)',
    info: '#F97316',
    infoBg: 'rgba(249, 115, 22, 0.2)',

    text: '#FFF7ED',
    textSecondary: '#FED7AA',
    textMuted: '#FB923C',
    textInverse: '#0D0806',

    border: 'rgba(249, 115, 22, 0.18)',
    borderLight: 'rgba(249, 115, 22, 0.3)',
    borderFocus: '#F97316',
    divider: 'rgba(249, 115, 22, 0.12)',
    overlay: 'rgba(10, 5, 3, 0.88)',
    modalBackground: '#1A0E0A',
    tabBarBackground: 'rgba(16, 9, 6, 0.92)',
  },
};
export const Colors = ThemePalettes.light;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BorderRadius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
  full: 9999,
};

const fontStack = FontTokens.regular;

export const Typography = {
  fontFamily: fontStack,
  fontSize: {
    xs: 11.5,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 26,
    xxxl: 30,
    display: 34,
  },
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '700' as const,
  },
};

export const FontFamilies = {
  displayRegular: FontTokens.regular,
  displayMedium: FontTokens.medium,
  displaySemiBold: FontTokens.semibold,
  displayBold: FontTokens.bold,
  displayExtraBold: FontTokens.bold,
  bodyRegular: FontTokens.regular,
  bodyMedium: FontTokens.medium,
  bodySemiBold: FontTokens.semibold,
  bodyBold: FontTokens.bold,
} as const;

export const Breakpoints = {
  compactMobileMax: 479,
  largeMobileMin: 480,
  largeMobileMax: 767,
  tabletPortraitMin: 768,
  tabletPortraitMax: 1023,
  tabletLandscapeMin: 1024,
  tabletLandscapeMax: 1366,
  desktopMin: 1367,
} as const;

export const PlanoraGradients = {
  background: ['#050814', '#080E21', '#070B19'] as const,
  brandTagline: ['#A855F7', '#818CF8', '#38BDF8'] as const,
  headlineAccent: ['#C084FC', '#818CF8', '#22D3EE'] as const,
  primaryButton: ['#7C3AED', '#6366F1', '#38BDF8'] as const,
  dividerPill: ['#D946EF', '#8B5CF6', '#22D3EE'] as const,
  featureTask: ['rgba(99, 102, 241, 0.55)', 'rgba(139, 92, 246, 0.22)', 'rgba(99, 102, 241, 0.08)'] as const,
  featureCalendar: ['rgba(168, 85, 247, 0.58)', 'rgba(236, 72, 153, 0.26)', 'rgba(168, 85, 247, 0.08)'] as const,
  featureExpense: ['rgba(16, 185, 129, 0.58)', 'rgba(6, 182, 212, 0.26)', 'rgba(16, 185, 129, 0.08)'] as const,
  featureSecurity: ['rgba(56, 189, 248, 0.58)', 'rgba(59, 130, 246, 0.26)', 'rgba(56, 189, 248, 0.08)'] as const,
};

export const PlanoraSurface = {
  navyDeep: '#050814',
  navyBase: '#070B19',
  glassFill: 'rgba(13, 19, 38, 0.72)',
  glassFillElevated: 'rgba(17, 25, 49, 0.84)',
  glassInputFill: 'rgba(14, 21, 42, 0.78)',
  glassBorderSubtle: 'rgba(255, 255, 255, 0.10)',
  glassBorderFocus: 'rgba(129, 140, 248, 0.75)',
};

export const PlanoraDashboardTokens = {
  cardRadius: 20,
  innerRadius: 19,
  compactRadius: 16,
  statAccents: {
    tasks: {
      primary: '#FB923C',
      secondary: '#F43F5E',
      border: ['rgba(251, 146, 60, 0.52)', 'rgba(244, 63, 94, 0.28)', 'rgba(251, 146, 60, 0.08)'] as const,
      tint: ['rgba(249, 115, 22, 0.24)', 'rgba(15, 23, 42, 0.72)'] as const,
      iconBg: ['rgba(251, 146, 60, 0.34)', 'rgba(244, 63, 94, 0.22)'] as const,
    },
    events: {
      primary: '#A855F7',
      secondary: '#6366F1',
      border: ['rgba(168, 85, 247, 0.55)', 'rgba(99, 102, 241, 0.28)', 'rgba(168, 85, 247, 0.08)'] as const,
      tint: ['rgba(139, 92, 246, 0.22)', 'rgba(15, 23, 42, 0.72)'] as const,
      iconBg: ['rgba(168, 85, 247, 0.34)', 'rgba(99, 102, 241, 0.22)'] as const,
    },
    expenses: {
      primary: '#10B981',
      secondary: '#06B6D4',
      border: ['rgba(16, 185, 129, 0.55)', 'rgba(6, 182, 212, 0.28)', 'rgba(16, 185, 129, 0.08)'] as const,
      tint: ['rgba(16, 185, 129, 0.22)', 'rgba(15, 23, 42, 0.72)'] as const,
      iconBg: ['rgba(16, 185, 129, 0.34)', 'rgba(20, 184, 166, 0.22)'] as const,
    },
    alarms: {
      primary: '#EC4899',
      secondary: '#F43F5E',
      border: ['rgba(236, 72, 153, 0.55)', 'rgba(244, 63, 94, 0.28)', 'rgba(236, 72, 153, 0.08)'] as const,
      tint: ['rgba(236, 72, 153, 0.22)', 'rgba(15, 23, 42, 0.72)'] as const,
      iconBg: ['rgba(236, 72, 153, 0.34)', 'rgba(244, 63, 94, 0.22)'] as const,
    },
  },
  animation: {
    entranceDuration: 380,
    staggerDelay: 70,
    offsetY: 16,
    pressScale: 0.97,
  },
} as const;

export const LiquidGlass = {
  card: {
    backgroundColor: Colors.glassCard,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: BorderRadius.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
  },
  modal: {
    backgroundColor: Colors.modalBackground,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: BorderRadius.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 16,
  },
};
