import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = React.memo(
  ({
    percentage,
    size = 96,
    strokeWidth = 9,
    color,
    label = 'Done',
  }) => {
    const { semantic } = useTheme();
    const reduceMotion = useReducedMotion();
    const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
    const ringColor = color || semantic.primary;

    const anim = useRef(new Animated.Value(reduceMotion ? clamped : 0)).current;
    const [displayPct, setDisplayPct] = React.useState(clamped);

    useEffect(() => {
      if (reduceMotion) {
        anim.setValue(clamped);
        setDisplayPct(clamped);
        return;
      }
      const id = anim.addListener(({ value }) => {
        setDisplayPct(Math.round(value));
      });
      const a = Animated.timing(anim, {
        toValue: clamped,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      });
      a.start();
      return () => {
        a.stop();
        anim.removeListener(id);
      };
    }, [anim, clamped, reduceMotion]);

    const r = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * r;
    const dashOffset = circumference - (displayPct / 100) * circumference;

    return (
      <View style={[styles.wrap, { width: size, height: size }]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={semantic.surfaceMuted}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            fill="none"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={styles.center}>
          <Text style={[styles.pctText, { color: semantic.textPrimary }]}>{displayPct}%</Text>
          {!!label && (
            <Text style={[styles.labelText, { color: semantic.textSecondary }]}>{label}</Text>
          )}
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 20,
  },
  labelText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 10.5,
  },
});
