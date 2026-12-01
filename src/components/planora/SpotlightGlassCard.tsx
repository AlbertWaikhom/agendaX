import React, { useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FontFamilies, PlanoraSurface } from '../../constants/theme';
import { HapticService } from '../../utils/haptics';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface SpotlightGlassCardProps {
  title: string;
  icon: React.ReactNode;
  accentColor: string;
  borderGradient: readonly [string, string, ...string[]];
  iconBgColors: readonly [string, string];
  compact?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable Planora glassmorphism feature card with:
 * - Subtle multi-stop gradient border
 * - Desktop web cursor spotlight & subtle elevation lift
 * - Tactile scale press feedback on touch devices
 */
export const SpotlightGlassCard: React.FC<SpotlightGlassCardProps> = React.memo(
  ({
    title,
    icon,
    accentColor,
    borderGradient,
    iconBgColors,
    compact = false,
    onPress,
    style,
  }) => {
    const reduceMotion = useReducedMotion();
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const [hovered, setHovered] = useState(false);
    const [spotlight, setSpotlight] = useState<{ x: number; y: number } | null>(null);

    const handlePressIn = () => {
      if (Platform.OS !== 'web') {
        HapticService.selection();
      }
      if (reduceMotion) return;
      Animated.spring(scaleAnim, {
        toValue: 0.97,
        speed: 40,
        bounciness: 4,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      if (reduceMotion) return;
      Animated.spring(scaleAnim, {
        toValue: 1,
        speed: 30,
        bounciness: 6,
        useNativeDriver: true,
      }).start();
    };

    const webGlassStyle: any =
      Platform.OS === 'web'
        ? {
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            transition: 'transform 200ms ease, box-shadow 220ms ease',
            transform: hovered && !reduceMotion ? 'translateY(-2px)' : 'translateY(0px)',
            boxShadow: hovered
              ? `0 12px 28px -8px ${accentColor}38, inset 0 1px 0 rgba(255,255,255,0.12)`
              : '0 8px 20px -10px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
          }
        : undefined;

    const webSpotlightStyle: any =
      Platform.OS === 'web' && hovered && spotlight
        ? {
            backgroundImage: `radial-gradient(180px circle at ${spotlight.x}px ${spotlight.y}px, ${accentColor}26, transparent 70%)`,
          }
        : undefined;

    return (
      <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          // @ts-ignore Web hover events supported in react-native-web
          onHoverIn={() => setHovered(true)}
          // @ts-ignore
          onHoverOut={() => {
            setHovered(false);
            setSpotlight(null);
          }}
          // @ts-ignore
          onMouseMove={(e: any) => {
            if (Platform.OS !== 'web') return;
            const rect = e.currentTarget?.getBoundingClientRect?.();
            if (rect) {
              setSpotlight({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
              });
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={title}
        >
          <LinearGradient
            colors={
              hovered
                ? [accentColor, borderGradient[1], borderGradient[0]]
                : borderGradient
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.gradientBorder,
              compact && styles.gradientBorderCompact,
            ]}
          >
            <View
              style={[
                styles.innerCard,
                compact && styles.innerCardCompact,
                webGlassStyle,
              ]}
            >
              {/* Web cursor spotlight layer */}
              {Platform.OS === 'web' && hovered && spotlight && (
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    styles.spotlightOverlay,
                    { pointerEvents: 'none' },
                    webSpotlightStyle,
                  ]}
                />
              )}

              {/* Subtle bottom accent glow */}
              <View
                style={[
                  styles.bottomGlow,
                  { pointerEvents: 'none', backgroundColor: accentColor, opacity: hovered ? 0.14 : 0.07 },
                ]}
              />

              {/* Icon Badge */}
              <LinearGradient
                colors={iconBgColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.iconBadge,
                  compact && styles.iconBadgeCompact,
                  {
                    borderColor: `${accentColor}44`,
                    shadowColor: accentColor,
                  },
                ]}
              >
                {icon}
              </LinearGradient>

              {/* Feature Label */}
              <Text
                style={[
                  styles.title,
                  compact && styles.titleCompact,
                ]}
                numberOfLines={2}
              >
                {title}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    );
  }
);

const styles = StyleSheet.create({
  gradientBorder: {
    borderRadius: 18,
    padding: 1,
  },
  gradientBorderCompact: {
    borderRadius: 15,
  },
  innerCard: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: PlanoraSurface.glassFill,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 15,
    minHeight: 74,
  },
  innerCardCompact: {
    gap: 11,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 12,
    minHeight: 62,
  },
  spotlightOverlay: {
    borderRadius: 17,
  },
  bottomGlow: {
    position: 'absolute',
    bottom: -18,
    left: 16,
    right: 16,
    height: 26,
    borderRadius: 99,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
    flexShrink: 0,
  },
  iconBadgeCompact: {
    width: 36,
    height: 36,
    borderRadius: 10,
  },
  title: {
    flex: 1,
    fontFamily: FontFamilies.displaySemiBold,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#F1F5F9',
    letterSpacing: -0.1,
  },
  titleCompact: {
    fontSize: 12.5,
    lineHeight: 17,
  },
});
