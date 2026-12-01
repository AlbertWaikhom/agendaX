import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { CountUpText } from '../planora/CountUpText';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { HapticService } from '../../utils/haptics';

export interface AnimatedStatCardProps {
  title: string;
  value: number;
  valuePrefix?: string;
  valueSuffix?: string;
  secondaryValueLabel?: string;
  subtitle?: string;
  icon: React.ReactNode;
  accentType: 'tasks' | 'events' | 'expenses' | 'alarms';
  delay?: number;
  progressRatio?: number;
  miniBars?: number[];
  compact?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export const AnimatedStatCard: React.FC<AnimatedStatCardProps> = React.memo(
  ({
    title,
    value,
    valuePrefix = '',
    valueSuffix = '',
    secondaryValueLabel,
    subtitle,
    icon,
    accentType,
    delay = 0,
    progressRatio,
    miniBars,
    compact = false,
    onPress,
    style,
  }) => {
    const { semantic, isDark } = useTheme();
    const reduceMotion = useReducedMotion();

    const palette =
      accentType === 'tasks'
        ? {
            bg: isDark ? '#1A213C' : '#EEF0FF',
            border: isDark ? 'rgba(129, 140, 248, 0.28)' : '#D5D9FF',
            accent: semantic.taskAccent,
            iconBg: isDark ? 'rgba(99, 91, 219, 0.28)' : '#FFFFFF',
          }
        : accentType === 'events'
          ? {
              bg: isDark ? '#17233D' : '#EAF2FF',
              border: isDark ? 'rgba(96, 165, 250, 0.28)' : '#CBE0FF',
              accent: semantic.eventAccent,
              iconBg: isDark ? 'rgba(67, 121, 222, 0.28)' : '#FFFFFF',
            }
          : accentType === 'expenses'
            ? {
                bg: isDark ? '#14272B' : '#E7F9F3',
                border: isDark ? 'rgba(39, 191, 145, 0.28)' : '#BFEFE0',
                accent: semantic.expenseAccent,
                iconBg: isDark ? 'rgba(39, 191, 145, 0.26)' : '#FFFFFF',
              }
            : {
                bg: isDark ? '#281B2C' : '#FDECEF',
                border: isDark ? 'rgba(239, 101, 117, 0.28)' : '#FAC8D0',
                accent: semantic.alarmAccent,
                iconBg: isDark ? 'rgba(239, 101, 117, 0.26)' : '#FFFFFF',
              };

    const hasEnteredRef = useRef(false);
    const enterOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
    const enterY = useRef(new Animated.Value(reduceMotion ? 0 : 12)).current;
    const pressScale = useRef(new Animated.Value(1)).current;
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
      if (reduceMotion) {
        enterOpacity.setValue(1);
        enterY.setValue(0);
        hasEnteredRef.current = true;
        return;
      }
      if (hasEnteredRef.current) return;
      hasEnteredRef.current = true;

      Animated.parallel([
        Animated.timing(enterOpacity, {
          toValue: 1,
          duration: 320,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(enterY, {
          toValue: 0,
          duration: 320,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, [delay, enterOpacity, enterY, reduceMotion]);

    const handlePressIn = () => {
      if (Platform.OS !== 'web') HapticService.selection();
      if (reduceMotion) return;
      Animated.spring(pressScale, {
        toValue: 0.97,
        speed: 40,
        bounciness: 4,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      if (reduceMotion) return;
      Animated.spring(pressScale, {
        toValue: 1,
        speed: 30,
        bounciness: 6,
        useNativeDriver: true,
      }).start();
    };

    const normalizedBars = miniBars && miniBars.length > 0 ? miniBars : [2, 4, 3, 5];
    const maxBar = Math.max(...normalizedBars, 1);

    const webHover: any =
      Platform.OS === 'web'
        ? {
            transition: 'transform 180ms ease, box-shadow 180ms ease',
            transform: hovered && !reduceMotion ? 'translateY(-2px)' : 'translateY(0px)',
          }
        : undefined;

    return (
      <Animated.View
        style={[
          {
            opacity: enterOpacity,
            transform: [{ translateY: enterY }, { scale: pressScale }],
            minWidth: 0,
          },
          style,
        ]}
      >
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          // @ts-ignore web hover
          onHoverIn={() => setHovered(true)}
          // @ts-ignore
          onHoverOut={() => setHovered(false)}
          accessibilityRole="button"
          accessibilityLabel={title}
        >
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.bg,
                borderColor: palette.border,
                ...(isDark ? {} : ThemeShadows.sm),
              },
              compact && styles.cardCompact,
              webHover,
            ]}
          >
            <View style={styles.topRow}>
              <View style={[styles.iconTile, { backgroundColor: palette.iconBg }]}>
                {icon}
              </View>
              <ChevronRight size={16} color={semantic.textSecondary} />
            </View>

            <Text style={[styles.title, { color: semantic.textSecondary }]} numberOfLines={1}>
              {title}
            </Text>

            <View style={styles.bottomRow}>
              <View style={styles.valueBlock}>
                <View style={styles.valueInline}>
                  <CountUpText
                    value={value}
                    prefix={valuePrefix}
                    suffix={valueSuffix}
                    style={[
                      styles.bigValue,
                      { color: semantic.textPrimary },
                      compact && styles.bigValueCompact,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.72}
                  />
                  {!!secondaryValueLabel && (
                    <Text style={[styles.secondaryVal, { color: semantic.textSecondary }]}>
                      {secondaryValueLabel}
                    </Text>
                  )}
                </View>

                {!!subtitle && (
                  <Text style={[styles.subtitle, { color: semantic.textSecondary }]} numberOfLines={1}>
                    {subtitle}
                  </Text>
                )}

                {progressRatio !== undefined && (
                  <View style={[styles.microTrack, { backgroundColor: `${palette.accent}26` }]}>
                    <View
                      style={[
                        styles.microFill,
                        {
                          backgroundColor: palette.accent,
                          width: `${Math.max(0, Math.min(100, Math.round(progressRatio * 100)))}%`,
                        },
                      ]}
                    />
                  </View>
                )}
              </View>

              {miniBars && (
                <View style={styles.miniChartWrap}>
                  <Svg width={38} height={24} viewBox="0 0 38 24">
                    {normalizedBars.slice(-4).map((b, i) => {
                      const h = Math.max(4, Math.round((b / maxBar) * 20));
                      return (
                        <Rect
                          key={i}
                          x={i * 10}
                          y={24 - h}
                          width={7}
                          height={h}
                          rx={2.5}
                          fill={palette.accent}
                          fillOpacity={i === 3 ? 0.95 : 0.4 + i * 0.14}
                        />
                      );
                    })}
                  </Svg>
                </View>
              )}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 118,
    justifyContent: 'space-between',
    minWidth: 0,
  },
  cardCompact: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    minHeight: 108,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12.5,
    marginBottom: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  valueBlock: {
    flex: 1,
    minWidth: 0,
  },
  valueInline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  bigValue: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 22,
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  bigValueCompact: {
    fontSize: 19,
  },
  secondaryVal: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13.5,
  },
  subtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    marginTop: 2,
  },
  microTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 7,
  },
  microFill: {
    height: '100%',
    borderRadius: 2,
  },
  miniChartWrap: {
    flexShrink: 0,
    marginBottom: 2,
  },
});
