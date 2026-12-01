import { Platform } from 'react-native';

/**
 * Platform-aware iOS-inspired font family tokens:
 * - iOS / iPadOS / macOS: native Apple SF Pro system font (`undefined` delegates to SF Pro)
 * - Android: locally bundled offline Inter weights as crisp SF Pro alternative
 * - Web / Windows: bundled Inter followed by OS system font stack (no external CDN requests)
 */
export const FontTokens = {
  regular: Platform.select({
    ios: undefined,
    android: 'Inter_400Regular',
    default: 'Inter_400Regular, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }),
  medium: Platform.select({
    ios: undefined,
    android: 'Inter_500Medium',
    default: 'Inter_500Medium, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }),
  semibold: Platform.select({
    ios: undefined,
    android: 'Inter_600SemiBold',
    default: 'Inter_600SemiBold, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }),
  bold: Platform.select({
    ios: undefined,
    android: 'Inter_700Bold',
    default: 'Inter_700Bold, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  }),
} as const;
