import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Typography, BorderRadius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { TodayScheduleItem, ScheduleItemData } from './TodayScheduleItem';

interface TodayScheduleSectionProps {
  items: ScheduleItemData[];
  onPressManage: () => void;
  onPressCreateTask: () => void;
  onPressItem: (item: ScheduleItemData) => void;
  onDeleteItem: (item: ScheduleItemData) => void;
  onToggleTask?: (id: string) => void;
}

export const TodayScheduleSection: React.FC<TodayScheduleSectionProps> = ({
  items,
  onPressManage,
  onPressCreateTask,
  onPressItem,
  onDeleteItem,
  onToggleTask,
}) => {
  const { colors, isDark } = useTheme();
  const btnScaleAnim = useRef(new Animated.Value(1)).current;

  const handleBtnPressIn = () => {
    Animated.spring(btnScaleAnim, {
      toValue: 0.92,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handleBtnPressOut = () => {
    Animated.spring(btnScaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 6,
    }).start();
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
            Today's Schedule
          </Text>
          {items.length > 0 && (
            <View style={[styles.badge, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0' }]}>
              <Text style={[styles.badgeText, { color: isDark ? '#CBD5E1' : '#475569' }]}>
                {items.length}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onPressManage();
          }}
          style={styles.manageBtn}
        >
          <Text style={[styles.manageText, { color: isDark ? '#94A3B8' : '#334155' }]}>
            Manage
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={isDark ? '#94A3B8' : '#334155'}
          />
        </TouchableOpacity>
      </View>

      {/* Content */}
      {items.length > 0 ? (
        <View style={styles.itemsList}>
          {items.map(item => (
            <TodayScheduleItem
              key={`${item.type}-${item.id}`}
              item={item}
              onPress={() => onPressItem(item)}
              onDelete={() => onDeleteItem(item)}
              onToggleComplete={
                item.type === 'task' && onToggleTask
                  ? () => onToggleTask(item.id)
                  : undefined
              }
            />
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: isDark ? colors.glassBorder : '#E2E8F0',
            },
          ]}
        >
          {/* Cursive script watermark on right */}
          <View style={styles.watermarkWrapper} pointerEvents="none">
            <Text
              style={[
                styles.scriptWatermark,
                { color: isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(59, 130, 246, 0.18)' },
              ]}
            >
              Make{'\n'}Today{'\n'}Count
            </Text>
            <View
              style={[
                styles.watermarkLine,
                { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.25)' : 'rgba(249, 115, 22, 0.35)' },
              ]}
            />
          </View>

          {/* Calendar Icon */}
          <View style={styles.emptyIconCircle}>
            <Ionicons name="calendar-outline" size={38} color="#3B82F6" />
          </View>

          {/* Title and Subtitle */}
          <Text style={[styles.emptyTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
            No items scheduled for today
          </Text>
          <Text style={[styles.emptySubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
            Your schedule is clean. Tap below to create your first item!
          </Text>

          {/* Create a Task Button */}
          <Animated.View style={{ transform: [{ scale: btnScaleAnim }] }}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPressIn={handleBtnPressIn}
              onPressOut={handleBtnPressOut}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                onPressCreateTask();
              }}
              style={styles.createBtn}
            >
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.createBtnText}>Create a Task</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    fontWeight: '700',
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  manageText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
  },
  itemsList: {
    gap: 8,
  },
  emptyCard: {
    borderRadius: BorderRadius.xxl,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  watermarkWrapper: {
    position: 'absolute',
    right: 16,
    top: 24,
    transform: [{ rotate: '12deg' }],
  },
  scriptWatermark: {
    fontFamily: Typography.fontFamily,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
    fontStyle: 'italic',
    letterSpacing: 0.5,
  },
  watermarkLine: {
    width: 60,
    height: 3,
    borderRadius: 2,
    marginTop: 4,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 18,
    marginBottom: 18,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FF6B4A',
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: BorderRadius.full,
    shadowColor: '#FF6B4A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  createBtnText: {
    fontFamily: Typography.fontFamily,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
