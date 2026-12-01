import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows } from '../../theme';
import { AnimationEasings } from '../../theme/animations';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

export interface AnimatedContainerProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  offsetY?: number;
  backgroundColor?: string;
  borderColor?: string;
  compact?: boolean;
  padding?: number;
  fillHeight?: boolean;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
}

/**
 * Clean unified AgendaX card container with subtle shadows, crisp 16–18px radius,
 * pointer hover elevation, and once-per-visit non-blocking entrance animation.
 */
export const AnimatedContainer: React.FC<AnimatedContainerProps> = React.memo(
  ({
    children,
    delay = 0,
    duration,
    offsetY,
    backgroundColor,
    borderColor,
    compact = false,
    padding,
    fillHeight = false,
    style,
    innerStyle,
  }) => {
    const { semantic, isDark } = useTheme();
    const animConfig = useResponsiveAnimation();
    const resolvedDuration = duration ?? animConfig.containerDuration;
    const resolvedOffset = offsetY ?? animConfig.translateOffset;

    const hasPlayedRef = useRef(false);
    const opacity = useRef(new Animated.Value(animConfig.reduceMotion ? 1 : 0)).current;
    const translateY = useRef(new Animated.Value(animConfig.reduceMotion ? 0 : resolvedOffset)).current;
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
      if (animConfig.reduceMotion) {
        opacity.setValue(1);
        translateY.setValue(0);
        hasPlayedRef.current = true;
        return;
      }
      if (hasPlayedRef.current) return;
      hasPlayedRef.current = true;

      const anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: resolvedDuration,
          delay,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: resolvedDuration,
          delay,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }, [animConfig.reduceMotion, delay, opacity, resolvedDuration, translateY]);

    const radius = compact ? 14 : 18;
    const webStyle: any =
      Platform.OS === 'web'
        ? {
            transition: 'box-shadow 170ms ease, border-color 170ms ease, transform 170ms cubic-bezier(0.22, 1, 0.36, 1)',
            boxShadow: hovered
              ? isDark
                ? '0 10px 24px -10px rgba(0,0,0,0.55)'
                : '0 10px 24px -8px rgba(23, 32, 51, 0.11)'
              : isDark
                ? '0 4px 16px -8px rgba(0,0,0,0.45)'
                : '0 3px 12px -4px rgba(23, 32, 51, 0.06)',
          }
        : undefined;

    return (
      <Animated.View
        style={[
          { opacity, transform: [{ translateY }], minWidth: 0 },
          fillHeight && { flex: 1 },
          style,
        ]}
        // @ts-ignore web pointer hover
        onMouseEnter={animConfig.supportsHover ? () => setHovered(true) : undefined}
        // @ts-ignore web pointer hover
        onMouseLeave={animConfig.supportsHover ? () => setHovered(false) : undefined}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: backgroundColor || semantic.surface,
              borderColor:
                borderColor ||
                (hovered
                  ? isDark
                    ? 'rgba(139, 128, 255, 0.35)'
                    : 'rgba(99, 91, 219, 0.25)'
                  : semantic.border),
              borderRadius: radius,
              padding: padding ?? (compact ? 14 : 18),
              ...(isDark ? {} : ThemeShadows.sm),
            },
            fillHeight && { flex: 1 },
            webStyle,
            innerStyle,
          ]}
        >
          {children}
        </View>
      </Animated.View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
