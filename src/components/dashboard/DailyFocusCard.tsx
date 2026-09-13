import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Typography, BorderRadius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

interface DailyFocusCardProps {
  completedTasks: number;
  totalTasks: number;
  completionRate: number;
  onPress: () => void;
}

export const DailyFocusCard: React.FC<DailyFocusCardProps> = ({
  completedTasks,
  totalTasks,
  completionRate,
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: completionRate,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [completionRate]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 6,
    }).start();
  };

  const getStatusText = () => {
    if (completionRate >= 100 && totalTasks > 0) return "You're Crushing It!";
    if (completionRate >= 50) return "Great Progress!";
    if (completionRate > 0) return "Keep Going!";
    return "You're Ready!";
  };

  const getSubText = () => {
    if (completionRate >= 100 && totalTasks > 0) return "All tasks done!";
    if (completionRate >= 50) return "Over halfway there.";
    return "Let's make it happen.";
  };

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onPress();
        }}
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderColor: isDark ? colors.glassBorder : '#E2E8F0',
          },
        ]}
      >
        {/* Subtle decorative mountain SVG/icon watermark in the background right */}
        <View style={styles.watermarkContainer} pointerEvents="none">
          <Ionicons
            name="triangle"
            size={110}
            color={isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(219, 234, 254, 0.45)'}
            style={styles.watermarkTriangle1}
          />
          <Ionicons
            name="triangle"
            size={80}
            color={isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(191, 219, 254, 0.55)'}
            style={styles.watermarkTriangle2}
          />
        </View>

        {/* Top row: Bullseye Icon + Titles + Percentage Badge */}
        <View style={styles.topRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="radio-button-on" size={28} color="#F59E0B" />
          </View>

          <View style={styles.titleCol}>
            <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
              Daily Focus & Productivity
            </Text>
            <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              {totalTasks > 0
                ? `${completedTasks} of ${totalTasks} tasks completed`
                : 'No tasks scheduled today'}
            </Text>
          </View>

          <View
            style={[
              styles.percentageBadge,
              { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9' },
            ]}
          >
            <Text
              style={[
                styles.percentageText,
                { color: isDark ? '#E2E8F0' : '#334155' },
              ]}
            >
              {completionRate}%
            </Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.bottomSection}>
          <View style={styles.progressTrackWrapper}>
            <View
              style={[
                styles.progressBarTrack,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0' },
              ]}
            >
              <Animated.View
                style={[
                  styles.progressBarFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 100],
                      outputRange: ['0%', '100%'],
                    }),
                    backgroundColor: completionRate >= 100 ? '#10B981' : (colors.accentCyan || '#06B6D4'),
                  },
                ]}
              />
            </View>
          </View>

          {/* Right Motivational link */}
          <View style={styles.motivationalRow}>
            <View style={styles.motivationalTextCol}>
              <Text style={styles.motivationalHeading}>{getStatusText()}</Text>
              <Text style={[styles.motivationalSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                {getSubText()}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={isDark ? '#94A3B8' : '#64748B'}
            />
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  card: {
    borderRadius: BorderRadius.xxl,
    padding: 16,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  watermarkContainer: {
    position: 'absolute',
    right: -10,
    bottom: -20,
    flexDirection: 'row',
    alignItems: 'flex-end',
    opacity: 0.8,
  },
  watermarkTriangle1: {
    marginRight: -30,
  },
  watermarkTriangle2: {
    marginBottom: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontFamily: Typography.fontFamily,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    marginTop: 2,
  },
  percentageBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginLeft: 8,
  },
  percentageText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
  },
  bottomSection: {
    marginTop: 4,
  },
  progressTrackWrapper: {
    marginBottom: 8,
  },
  progressBarTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  motivationalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  motivationalTextCol: {
    alignItems: 'flex-end',
  },
  motivationalHeading: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  motivationalSub: {
    fontFamily: Typography.fontFamily,
    fontSize: 10,
    fontWeight: '500',
  },
});
