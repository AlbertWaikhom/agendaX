import { TextStyle } from 'react-native';
import { FontTokens } from './fonts';

export type TypographyVariant =
  | 'display'
  | 'heading'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'caption'
  | 'label'
  | 'button'
  | 'numeric'
  | 'monospace';

export const AppTypography: Record<TypographyVariant, TextStyle> = {
  display: {
    fontFamily: FontTokens.bold,
    fontWeight: '700',
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.6,
  },
  heading: {
    fontFamily: FontTokens.bold,
    fontWeight: '700',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  title: {
    fontFamily: FontTokens.semibold,
    fontWeight: '600',
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.25,
  },
  subtitle: {
    fontFamily: FontTokens.semibold,
    fontWeight: '600',
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: FontTokens.regular,
    fontWeight: '400',
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: FontTokens.regular,
    fontWeight: '400',
    fontSize: 12.5,
    lineHeight: 18,
  },
  label: {
    fontFamily: FontTokens.medium,
    fontWeight: '500',
    fontSize: 11.5,
    lineHeight: 16,
  },
  button: {
    fontFamily: FontTokens.semibold,
    fontWeight: '600',
    fontSize: 15,
    lineHeight: 20,
  },
  numeric: {
    fontFamily: FontTokens.bold,
    fontWeight: '700',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  monospace: {
    fontFamily: FontTokens.mono,
    fontWeight: '400',
    fontSize: 13.5,
    lineHeight: 20,
  },
};

export const TabularNumeralStyle: TextStyle = {
  fontVariant: ['tabular-nums'],
};
