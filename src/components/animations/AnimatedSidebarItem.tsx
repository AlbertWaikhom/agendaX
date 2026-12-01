import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandGradients } from '../../theme/gradients';
import { AnimationDurations, AnimationEasings } from '../../theme/animations';
import { ThemeTypography } from '../../theme';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

interface AnimatedSidebarItemProps {
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  active: boolean;
  collapsed: boolean;
  accentColor: string;
  badge?: number;
  onPress: () => void;
  onTooltipHover?: (hovered: boolean, label: string, topOffset: number, badge?: number) => void;
}

/**
 * Interactive AgendaX Sidebar navigation item:
 * - Animated gradient reveal on hover & smooth active purple-to-blue pill transition
 * - Horizontal icon + label micro-glide on hover
 * - Fixed-width icon slot so icons stay aligned during collapse/expand
 * - Smooth label opacity + slide transition when expanding/collapsing
 */
export const AnimatedSidebarItem: React.FC<AnimatedSidebarItemProps> = React.memo(
  ({
    label,
    Icon,
    active,
    collapsed,
    accentColor,
    badge,
    onPress,
    onTooltipHover,
  }) => {
    const animConfig = useResponsiveAnimation();
    const [hovered, setHovered] = useState(false);
    const layoutTopRef = useRef(0);

    const hoverAnim = useRef(new Animated.Value(0)).current;
    const activeAnim = useRef(new Animated.Value(active ? 1 : 0)).current;
    const pressScale = useRef(new Animated.Value(1)).current;
    const labelAnim = useRef(new Animated.Value(collapsed ? 0 : 1)).current;

    useEffect(() => {
      if (animConfig.reduceMotion) {
        activeAnim.setValue(active ? 1 : 0);
        return;
      }
      Animated.timing(activeAnim, {
        toValue: active ? 1 : 0,
        duration: AnimationDurations.tabSwitch,
        easing: AnimationEasings.easeOut,
        useNativeDriver: false,
      }).start();
    }, [active, activeAnim, animConfig.reduceMotion]);

    useEffect(() => {
      if (animConfig.reduceMotion) {
        hoverAnim.setValue(hovered ? 1 : 0);
        return;
      }
      Animated.timing(hoverAnim, {
        toValue: hovered ? 1 : 0,
        duration: AnimationDurations.hover,
        easing: AnimationEasings.easeOut,
        useNativeDriver: false,
      }).start();
    }, [animConfig.reduceMotion, hoverAnim, hovered]);

    useEffect(() => {
      if (animConfig.reduceMotion) {
        labelAnim.setValue(collapsed ? 0 : 1);
        return;
      }
      Animated.timing(labelAnim, {
        toValue: collapsed ? 0 : 1,
        duration: AnimationDurations.sidebarToggle,
        easing: AnimationEasings.decelerate,
        useNativeDriver: false,
      }).start();
    }, [animConfig.reduceMotion, collapsed, labelAnim]);

    const handleLayout = (e: LayoutChangeEvent) => {
      layoutTopRef.current = e.nativeEvent.layout.y;
    };

    const handleHoverIn = () => {
      setHovered(true);
      if (collapsed && onTooltipHover) {
        onTooltipHover(true, label, layoutTopRef.current, badge);
      }
    };

    const handleHoverOut = () => {
      setHovered(false);
      if (onTooltipHover) {
        onTooltipHover(false, label, layoutTopRef.current, badge);
      }
    };

    const handlePressIn = () => {
      if (animConfig.reduceMotion) return;
      Animated.timing(pressScale, {
        toValue: 0.97,
        duration: 100,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      if (animConfig.reduceMotion) return;
      Animated.timing(pressScale, {
        toValue: 1,
        duration: 160,
        easing: AnimationEasings.easeOut,
        useNativeDriver: true,
      }).start();
    };

    // Subtle horizontal glide when hovering inactive item
    const glideX = hoverAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, active || collapsed ? 0 : 4],
    });

    const iconScale = hoverAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.07],
    });

    const indicatorScaleY = activeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.25, 1],
    });

    const labelTranslateX = labelAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-8, 0],
    });

    const borderHighlightOpacity = hoverAnim;

    const iconColor = active ? '#FFFFFF' : hovered ? '#F8FAFC' : '#A9B8D4';
    const textColor = active ? '#FFFFFF' : hovered ? '#FFFFFF' : '#CBD6EC';

    return (
      <Pressable
        onLayout={handleLayout}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        // @ts-ignore web pointer hover
        onHoverIn={animConfig.supportsHover ? handleHoverIn : undefined}
        // @ts-ignore web pointer hover
        onHoverOut={animConfig.supportsHover ? handleHoverOut : undefined}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        style={[styles.pressable, collapsed && styles.pressableCollapsed]}
      >
        <Animated.View
          style={[
            styles.rowShell,
            collapsed && styles.rowShellCollapsed,
            {
              transform: [{ scale: pressScale }],
            },
            Platform.OS === 'web'
              ? ({
                  transition: 'border-color 170ms ease, box-shadow 170ms ease',
                  boxShadow: active
                    ? '0 6px 16px -6px rgba(99, 91, 219, 0.55)'
                    : 'none',
                } as any)
              : null,
          ]}
        >
          {/* Hover Gradient Overlay */}
          {!active && (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.fillLayer,
                { opacity: hoverAnim },
              ]}
            >
              <LinearGradient
                colors={BrandGradients.sidebarHover}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  styles.hoverBorder,
                  { opacity: borderHighlightOpacity },
                ]}
              />
            </Animated.View>
          )}

          {/* Active Purple-to-Blue Brand Gradient Layer */}
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.fillLayer,
              { opacity: activeAnim },
            ]}
          >
            <LinearGradient
              colors={BrandGradients.sidebarActive}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.activeBorder} />
          </Animated.View>

          {/* Animated Left Active Indicator Bar */}
          {!collapsed && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.leftIndicator,
                {
                  opacity: activeAnim,
                  transform: [{ scaleY: indicatorScaleY }],
                },
              ]}
            />
          )}

          {/* Fixed Icon Container keeps alignment locked across collapse/expand */}
          <Animated.View
            style={[
              styles.iconSlot,
              {
                transform: [{ translateX: glideX }, { scale: iconScale }],
              },
            ]}
          >
            <Icon size={18} color={iconColor} strokeWidth={active ? 2.25 : 2} />
          </Animated.View>

          {/* Label + Badge fade/slide during collapse & expand */}
          {!collapsed && (
            <Animated.View
              style={[
                styles.labelGroup,
                {
                  opacity: labelAnim,
                  transform: [
                    { translateX: Animated.add(glideX, labelTranslateX) },
                  ],
                },
              ]}
            >
              <Text
                style={[
                  styles.labelText,
                  {
                    color: textColor,
                    fontFamily: active
                      ? ThemeTypography.fonts.displayBold
                      : ThemeTypography.fonts.displaySemiBold,
                  },
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
              {badge !== undefined && badge > 0 && (
                <View
                  style={[
                    styles.badgePill,
                    active
                      ? styles.badgePillActive
                      : { backgroundColor: `${accentColor}30` },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: active ? '#FFFFFF' : '#E2E8F0' },
                    ]}
                  >
                    {badge > 99 ? '99+' : badge}
                  </Text>
                </View>
              )}
            </Animated.View>
          )}
        </Animated.View>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  pressable: {
    marginBottom: 4,
  },
  pressableCollapsed: {
    alignItems: 'center',
  },
  rowShell: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    height: 41,
    borderRadius: 12,
    paddingRight: 10,
    overflow: 'hidden',
  },
  rowShellCollapsed: {
    width: 44,
    paddingRight: 0,
    justifyContent: 'center',
  },
  fillLayer: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  hoverBorder: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(155, 107, 232, 0.34)',
  },
  activeBorder: {
    ...StyleSheet.absoluteFill,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  leftIndicator: {
    position: 'absolute',
    left: 2,
    top: 8,
    bottom: 8,
    width: 3,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
  },
  iconSlot: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    gap: 6,
  },
  labelText: {
    flex: 1,
    fontSize: 13.2,
    letterSpacing: -0.1,
  },
  badgePill: {
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgePillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  badgeText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
