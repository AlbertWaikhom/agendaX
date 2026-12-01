import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandGradients } from '../../theme/gradients';
import { AnimationDurations, AnimationEasings } from '../../theme/animations';
import { ThemeTypography } from '../../theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface AnimatedTooltipProps {
  visible: boolean;
  label: string;
  badgeText?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Floating animated tooltip pill rendered outside clipped scroll areas
 * for collapsed sidebar navigation items and toolbar actions.
 */
export const AnimatedTooltip: React.FC<AnimatedTooltipProps> = React.memo(
  ({ visible, label, badgeText, style }) => {
    const reduceMotion = useReducedMotion();
    const opacity = useRef(new Animated.Value(0)).current;
    const translateX = useRef(new Animated.Value(-6)).current;

    useEffect(() => {
      if (reduceMotion) {
        opacity.setValue(visible ? 1 : 0);
        translateX.setValue(0);
        return;
      }

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: visible ? 1 : 0,
          duration: visible ? AnimationDurations.hover : 120,
          easing: AnimationEasings.easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: visible ? 0 : -6,
          duration: visible ? AnimationDurations.hover : 120,
          easing: AnimationEasings.easeOut,
          useNativeDriver: true,
        }),
      ]).start();
    }, [opacity, reduceMotion, translateX, visible]);

    if (!visible && reduceMotion) return null;

    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.container,
          {
            opacity,
            transform: [{ translateX }],
          },
          Platform.OS === 'web'
            ? ({
                boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.42)',
              } as any)
            : null,
          style,
        ]}
      >
        <LinearGradient
          colors={BrandGradients.sidebarSurface}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pill}
        >
          <View style={styles.arrow} />
          <Text style={styles.text} numberOfLines={1}>
            {label}
          </Text>
          {!!badgeText && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badgeText}</Text>
            </View>
          )}
        </LinearGradient>
      </Animated.View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(155, 107, 232, 0.35)',
  },
  arrow: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#9B6BE8',
  },
  text: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  badge: {
    backgroundColor: 'rgba(99, 91, 219, 0.35)',
    borderRadius: 99,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10.5,
    color: '#E0E7FF',
  },
});
