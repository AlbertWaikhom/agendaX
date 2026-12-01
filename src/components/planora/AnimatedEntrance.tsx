import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface AnimatedEntranceProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  offsetY?: number;
  initialScale?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * GPU-friendly staggered entrance animation using opacity + transform.
 * Automatically short-circuits when Reduce Motion is active.
 */
export const AnimatedEntrance: React.FC<AnimatedEntranceProps> = ({
  children,
  delay = 0,
  duration = 460,
  offsetY = 16,
  initialScale = 1,
  style,
}) => {
  const reduceMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : offsetY)).current;
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : initialScale)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(1);
      return;
    }

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      ...(initialScale !== 1
        ? [
            Animated.timing(scale, {
              toValue: 1,
              duration,
              delay,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]
        : []),
    ]);

    anim.start();
    return () => anim.stop();
  }, [delay, duration, initialScale, opacity, reduceMotion, scale, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [
            { translateY },
            ...(initialScale !== 1 ? [{ scale }] : []),
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};
