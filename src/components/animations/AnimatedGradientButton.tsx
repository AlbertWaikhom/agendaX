import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandGradients, GradientTuple } from '../../theme/gradients';
import { AnimationDurations, AnimationEasings, SpringConfigs } from '../../theme/animations';
import { ThemeTypography } from '../../theme';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

interface AnimatedGradientButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  colors?: GradientTuple;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/**
 * Interactive brand gradient CTA button with smooth spring press-feedback
 * and subtle elevation lift on pointer hover.
 */
export const AnimatedGradientButton: React.FC<AnimatedGradientButtonProps> = React.memo(
  ({
    title,
    onPress,
    icon,
    colors = BrandGradients.primary,
    loading = false,
    disabled = false,
    compact = false,
    style,
    textStyle,
    accessibilityLabel,
  }) => {
    const config = useResponsiveAnimation();
    const scale = useRef(new Animated.Value(1)).current;
    const [hovered, setHovered] = useState(false);

    const handlePressIn = () => {
      if (config.reduceMotion || disabled || loading) return;
      Animated.timing(scale, {
        toValue: 0.97,
        duration: AnimationDurations.press,
        easing: AnimationEasings.easeOut,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      if (config.reduceMotion) return;
      Animated.spring(scale, {
        toValue: 1,
        ...SpringConfigs.button,
      }).start();
    };

    const webStyle: any =
      Platform.OS === 'web'
        ? {
            transition: 'transform 170ms ease, box-shadow 170ms ease, filter 170ms ease',
            transform: hovered && !disabled && !config.reduceMotion ? [{ translateY: -1 }] : undefined,
            boxShadow:
              hovered && !disabled
                ? '0 8px 20px -6px rgba(99, 91, 219, 0.45)'
                : '0 4px 12px -4px rgba(99, 91, 219, 0.28)',
          }
        : undefined;

    return (
      <Pressable
        disabled={disabled || loading}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        // @ts-ignore web pointer hover
        onHoverIn={config.supportsHover ? () => setHovered(true) : undefined}
        // @ts-ignore web pointer hover
        onHoverOut={config.supportsHover ? () => setHovered(false) : undefined}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        style={style}
      >
        <Animated.View
          style={[
            styles.wrap,
            {
              opacity: disabled ? 0.52 : 1,
              transform: [{ scale }],
            },
            webStyle,
          ]}
        >
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.gradient, compact ? styles.compact : styles.regular]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                {icon && <View style={styles.iconWrap}>{icon}</View>}
                <Text style={[styles.label, compact && styles.labelCompact, textStyle]} numberOfLines={1}>
                  {title}
                </Text>
              </>
            )}
          </LinearGradient>
        </Animated.View>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  regular: {
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  compact: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  labelCompact: {
    fontSize: 12.5,
  },
});
