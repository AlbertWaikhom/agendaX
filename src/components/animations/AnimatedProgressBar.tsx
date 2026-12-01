import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { BrandGradients, GradientTuple } from '../../theme/gradients';
import { AnimationDurations, AnimationEasings } from '../../theme/animations';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface AnimatedProgressBarProps {
  /** Progress value between 0 and 100 */
  progress: number;
  height?: number;
  gradientColors?: GradientTuple;
  fillColor?: string;
  trackColor?: string;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Smoothly animates a progress track toward its current percentage value (0–100)
 * using native/GPU-friendly width interpolation on layout mount and value updates.
 */
export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  progress,
  height = 8,
  gradientColors = BrandGradients.primary,
  fillColor,
  trackColor,
  duration = AnimationDurations.progressFill,
  style,
}) => {
  const { semantic } = useTheme();
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const widthAnim = useRef(new Animated.Value(reduceMotion ? clamped : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      widthAnim.setValue(clamped);
      return;
    }

    const anim = Animated.timing(widthAnim, {
      toValue: clamped,
      duration,
      easing: AnimationEasings.decelerate,
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [clamped, duration, reduceMotion, widthAnim]);

  const animatedWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: trackColor || semantic.surfaceMuted,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fillWrap,
          {
            width: animatedWidth,
            height,
            borderRadius: height / 2,
          },
        ]}
      >
        {fillColor ? (
          <View style={[styles.fillSolid, { backgroundColor: fillColor, borderRadius: height / 2 }]} />
        ) : (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.fillSolid, { borderRadius: height / 2 }]}
          />
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fillWrap: {
    overflow: 'hidden',
  },
  fillSolid: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
