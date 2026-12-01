import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows } from '../../theme';
import { AnimationDurations, AnimationEasings, getCappedStaggerDelay } from '../../theme/animations';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

interface AnimatedCardProps {
  children: React.ReactNode;
  index?: number;
  delay?: number;
  onPress?: () => void;
  onLongPress?: () => void;
  accentColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  padding?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

/**
 * Interactive card component with staggered entrance, press-scale feedback,
 * and smooth pointer hover elevation on tablet/desktop/web.
 */
export const AnimatedCard: React.FC<AnimatedCardProps> = React.memo(
  ({
    children,
    index = 0,
    delay,
    onPress,
    onLongPress,
    accentColor,
    backgroundColor,
    borderColor,
    padding = 16,
    radius = 16,
    style,
    contentStyle,
    disabled = false,
  }) => {
    const { semantic, isDark } = useTheme();
    const config = useResponsiveAnimation();
    const resolvedDelay =
      delay ?? getCappedStaggerDelay(index, config.staggerDelay, AnimationDurations.maxStaggerItems);

    const opacity = useRef(new Animated.Value(config.reduceMotion ? 1 : 0)).current;
    const translateY = useRef(new Animated.Value(config.reduceMotion ? 0 : 12)).current;
    const pressScale = useRef(new Animated.Value(1)).current;
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
      if (config.reduceMotion) {
        opacity.setValue(1);
        translateY.setValue(0);
        return;
      }
      const anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: config.containerDuration,
          delay: resolvedDelay,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: config.containerDuration,
          delay: resolvedDelay,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }, [config.containerDuration, config.reduceMotion, opacity, resolvedDelay, translateY]);

    const animatePress = (toValue: number) => {
      if (config.reduceMotion) return;
      Animated.timing(pressScale, {
        toValue,
        duration: AnimationDurations.press,
        easing: AnimationEasings.easeOut,
        useNativeDriver: true,
      }).start();
    };

    const resolvedBorder =
      borderColor ||
      (hovered
        ? accentColor
          ? `${accentColor}66`
          : isDark
            ? 'rgba(139, 128, 255, 0.45)'
            : 'rgba(99, 91, 219, 0.35)'
        : semantic.border);

    const webHoverStyle: any =
      Platform.OS === 'web'
        ? {
            transition: 'box-shadow 170ms ease, border-color 170ms ease, transform 170ms ease',
            transform: hovered && !config.reduceMotion ? [{ translateY: -2 }] : undefined,
            boxShadow: hovered
              ? isDark
                ? '0 10px 24px -10px rgba(0,0,0,0.55)'
                : '0 10px 24px -8px rgba(23, 32, 51, 0.12)'
              : isDark
                ? '0 4px 14px -8px rgba(0,0,0,0.42)'
                : '0 3px 10px -4px rgba(23, 32, 51, 0.05)',
          }
        : undefined;

    const inner = (
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: backgroundColor || semantic.surface,
            borderColor: resolvedBorder,
            borderRadius: radius,
            padding,
            opacity,
            transform: [{ translateY }, { scale: pressScale }],
            ...(isDark ? {} : ThemeShadows.sm),
          },
          webHoverStyle,
          contentStyle,
        ]}
      >
        {children}
      </Animated.View>
    );

    if (!onPress && !onLongPress) {
      return (
        <Animated.View
          style={style}
          // @ts-ignore web pointer hover
          onMouseEnter={config.supportsHover ? () => setHovered(true) : undefined}
          // @ts-ignore web pointer hover
          onMouseLeave={config.supportsHover ? () => setHovered(false) : undefined}
        >
          {inner}
        </Animated.View>
      );
    }

    return (
      <Pressable
        disabled={disabled}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={() => animatePress(0.985)}
        onPressOut={() => animatePress(1)}
        // @ts-ignore web pointer hover
        onHoverIn={config.supportsHover ? () => setHovered(true) : undefined}
        // @ts-ignore web pointer hover
        onHoverOut={config.supportsHover ? () => setHovered(false) : undefined}
        style={style}
      >
        {inner}
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
