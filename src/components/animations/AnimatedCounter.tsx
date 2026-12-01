import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { CountUpText } from '../planora/CountUpText';

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  format?: (val: number) => string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

/**
 * Standardized AnimatedCounter component backed by CountUpText with tabular-numerals support.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = (props) => {
  return <CountUpText {...props} />;
};
