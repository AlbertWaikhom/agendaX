import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, Text, TextStyle } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface CountUpTextProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  format?: (val: number) => string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number;
}

/**
 * Smooth animated number counter inspired by React Bits CountUp.
 * Transitions cleanly whenever `value` changes and respects reduced-motion.
 */
export const CountUpText: React.FC<CountUpTextProps> = ({
  value,
  prefix = '',
  suffix = '',
  duration = 550,
  format,
  style,
  numberOfLines,
  adjustsFontSizeToFit,
  minimumFontScale,
}) => {
  const reduceMotion = useReducedMotion();
  const animVal = useRef(new Animated.Value(value)).current;
  const prevValRef = useRef(value);
  const [displayValue, setDisplayValue] = useState<number>(value);

  useEffect(() => {
    if (reduceMotion) {
      prevValRef.current = value;
      animVal.setValue(value);
      setDisplayValue(value);
      return;
    }

    const startVal = prevValRef.current;
    if (startVal === value) {
      setDisplayValue(value);
      return;
    }

    animVal.setValue(startVal);
    const listenerId = animVal.addListener(({ value: v }) => {
      setDisplayValue(Math.round(v));
    });

    const anim = Animated.timing(animVal, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    anim.start(() => {
      prevValRef.current = value;
      setDisplayValue(value);
    });

    return () => {
      anim.stop();
      animVal.removeListener(listenerId);
    };
  }, [animVal, duration, reduceMotion, value]);

  const formatted = format ? format(displayValue) : displayValue.toLocaleString();

  return (
    <Text
      style={style}
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      minimumFontScale={minimumFontScale}
    >
      {`${prefix}${formatted}${suffix}`}
    </Text>
  );
};
