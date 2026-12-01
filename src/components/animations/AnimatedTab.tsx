import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { AnimationDurations, AnimationEasings, SpringConfigs } from '../../theme/animations';
import { ModuleGradientKey, ModuleHoverTints, ModuleTabGradients } from '../../theme/gradients';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

export interface AnimatedTabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface SingleTabProps<T extends string> {
  option: AnimatedTabOption<T>;
  active: boolean;
  moduleKey: ModuleGradientKey;
  onPress: () => void;
}

function AnimatedTabItem<T extends string>({
  option,
  active,
  moduleKey,
  onPress,
}: SingleTabProps<T>) {
  const { semantic, isDark } = useTheme();
  const animConfig = useResponsiveAnimation();
  const [hovered, setHovered] = useState(false);

  const activeAnim = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (animConfig.reduceMotion) {
      activeAnim.setValue(active ? 1 : 0);
      return;
    }
    Animated.spring(activeAnim, {
      toValue: active ? 1 : 0,
      ...SpringConfigs.tab,
      useNativeDriver: true,
    }).start();
  }, [active, activeAnim, animConfig.reduceMotion]);

  const gradientColors = ModuleTabGradients[moduleKey] || ModuleTabGradients.brand;
  const hoverBg = isDark
    ? ModuleHoverTints[moduleKey].dark
    : ModuleHoverTints[moduleKey].light;

  const pillScale = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (!animConfig.reduceMotion) {
          Animated.timing(pressScale, {
            toValue: 0.96,
            duration: 95,
            useNativeDriver: true,
          }).start();
        }
      }}
      onPressOut={() => {
        if (!animConfig.reduceMotion) {
          Animated.timing(pressScale, {
            toValue: 1,
            duration: AnimationDurations.hover,
            easing: AnimationEasings.easeOut,
            useNativeDriver: true,
          }).start();
        }
      }}
      // @ts-ignore web pointer hover
      onHoverIn={animConfig.supportsHover ? () => setHovered(true) : undefined}
      // @ts-ignore web pointer hover
      onHoverOut={animConfig.supportsHover ? () => setHovered(false) : undefined}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{ borderRadius: 10 }}
    >
      <Animated.View
        style={[
          styles.tabItem,
          !active && hovered && { backgroundColor: hoverBg },
          active && !isDark ? ThemeShadows.sm : null,
          { transform: [{ scale: pressScale }] },
          Platform.OS === 'web'
            ? ({
                transition: 'background-color 160ms ease, box-shadow 180ms ease',
                boxShadow: active
                  ? '0 4px 12px -4px rgba(99, 91, 219, 0.36)'
                  : 'none',
              } as any)
            : null,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.activeGradientLayer,
            {
              opacity: activeAnim,
              transform: [{ scale: pillScale }],
            },
          ]}
        >
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <View style={styles.tabContentRow}>
          {option.icon}
          <Text
            style={[
              styles.tabLabel,
              {
                color: active
                  ? '#FFFFFF'
                  : hovered
                    ? semantic.textPrimary
                    : semantic.textSecondary,
                fontFamily: active
                  ? ThemeTypography.fonts.displayBold
                  : ThemeTypography.fonts.displaySemiBold,
              },
            ]}
            numberOfLines={1}
          >
            {option.label}
          </Text>
          {option.count !== undefined && (
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor: active
                    ? 'rgba(255, 255, 255, 0.22)'
                    : semantic.surfaceMuted,
                },
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  { color: active ? '#FFFFFF' : semantic.textSecondary },
                ]}
              >
                {option.count}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

interface AnimatedTabBarProps<T extends string> {
  options: Array<AnimatedTabOption<T>>;
  value: T;
  onChange: (val: T) => void;
  moduleKey?: ModuleGradientKey;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Gradient-powered animated tab bar / segmented control with smooth active transitions
 * and hover highlights tailored per AgendaX module.
 */
export function AnimatedTab<T extends string>({
  options,
  value,
  onChange,
  moduleKey = 'brand',
  scrollable = false,
  style,
}: AnimatedTabBarProps<T>) {
  const { semantic } = useTheme();

  const items = options.map((opt) => (
    <AnimatedTabItem
      key={opt.id}
      option={opt}
      active={opt.id === value}
      moduleKey={moduleKey}
      onPress={() => onChange(opt.id)}
    />
  ));

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[
          styles.wrapScroll,
          { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
          style,
        ]}
        contentContainerStyle={styles.scrollInner}
      >
        {items}
      </ScrollView>
    );
  }

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
        style,
      ]}
    >
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    padding: 4,
    borderRadius: 13,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  wrapScroll: {
    borderRadius: 13,
    borderWidth: 1,
    flexGrow: 0,
  },
  scrollInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  tabItem: {
    position: 'relative',
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 7.5,
    overflow: 'hidden',
  },
  activeGradientLayer: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  tabContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabLabel: {
    fontSize: 12.8,
  },
  countBadge: {
    paddingHorizontal: 6.5,
    paddingVertical: 1.5,
    borderRadius: 99,
  },
  countText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
