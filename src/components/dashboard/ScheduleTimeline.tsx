import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Briefcase,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Heart,
  Layers,
  Trash2,
  User,
  Wallet,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { Priority, TaskStatus } from '../../types';
import { formatTimePretty } from '../../utils';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { PriorityBadge, StatusBadge } from '../ui/Badges';
import { EmptyState } from './EmptyState';

export interface TimelineActivityItem {
  id: string;
  type: 'task' | 'event';
  title: string;
  description?: string;
  time?: string;
  endTime?: string;
  category?: string;
  priority?: Priority;
  status?: TaskStatus;
  completed?: boolean;
  location?: string;
  color?: string;
}

interface ScheduleTimelineProps {
  items: TimelineActivityItem[];
  compact?: boolean;
  fillHeight?: boolean;
  delay?: number;
  onPressManage: () => void;
  onPressCreateTask: () => void;
  onPressItem: (item: TimelineActivityItem) => void;
  onToggleTask: (id: string) => void;
  onDeleteItem?: (item: TimelineActivityItem) => void;
}

function getCategoryIcon(category?: string, type?: 'task' | 'event') {
  const cat = (category || '').toLowerCase();
  if (cat.includes('finance') || cat.includes('expense')) return { Icon: Wallet, color: '#27BF91' };
  if (cat.includes('health')) return { Icon: Heart, color: '#EF6575' };
  if (cat.includes('project')) return { Icon: Layers, color: '#9B6BE8' };
  if (cat.includes('personal')) return { Icon: User, color: '#4379DE' };
  if (cat.includes('work')) return { Icon: Briefcase, color: '#635BDB' };
  if (type === 'event') return { Icon: Calendar, color: '#4379DE' };
  return { Icon: Clock, color: '#635BDB' };
}

function computeOverdue(item: TimelineActivityItem): boolean {
  if (item.completed || !item.time) return false;
  const now = new Date();
  const curMins = now.getHours() * 60 + now.getMinutes();
  const [h, m] = item.time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return false;
  return curMins > h * 60 + m + 30;
}

export const ScheduleTimeline: React.FC<ScheduleTimelineProps> = React.memo(
  ({
    items,
    compact = false,
    fillHeight = false,
    delay = 220,
    onPressManage,
    onPressCreateTask,
    onPressItem,
    onToggleTask,
    onDeleteItem,
  }) => {
    const { semantic } = useTheme();

    return (
      <AnimatedContainer delay={delay} compact={compact} fillHeight={fillHeight}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View style={[styles.headerIcon, { backgroundColor: semantic.eventPastel }]}>
              <Calendar size={16} color={semantic.eventAccent} strokeWidth={2.2} />
            </View>
            <Text style={[styles.title, { color: semantic.textPrimary }]}>Today's Schedule</Text>
            {items.length > 0 && (
              <View style={[styles.countPill, { backgroundColor: semantic.surfaceSecondary }]}>
                <Text style={[styles.countText, { color: semantic.textSecondary }]}>{items.length}</Text>
              </View>
            )}
          </View>

          <Pressable onPress={onPressManage} style={styles.manageBtn} hitSlop={8}>
            <Text style={[styles.manageText, { color: semantic.primary }]}>Manage</Text>
            <ChevronRight size={14} color={semantic.primary} />
          </Pressable>
        </View>

        {items.length === 0 ? (
          <EmptyState
            icon={<Calendar size={22} color={semantic.eventAccent} strokeWidth={2} />}
            title="Your schedule is clear today"
            subtitle="Plan tasks or calendar events to see your structured daily timeline."
            actionLabel="Create Task"
            onAction={onPressCreateTask}
            accentColor={semantic.primary}
            compact={compact}
          />
        ) : (
          <View style={styles.timelineList}>
            {items.map((item, idx) => {
              const { Icon: CatIcon, color: catColor } = getCategoryIcon(item.category, item.type);
              const isLast = idx === items.length - 1;
              const effectiveStatus: TaskStatus = item.completed
                ? 'completed'
                : item.status === 'in_progress'
                  ? 'in_progress'
                  : 'pending';
              const isOverdue = computeOverdue(item);

              return (
                <View key={`${item.type}-${item.id}`} style={styles.timelineRow}>
                  <View style={[styles.timeCol, compact && styles.timeColCompact]}>
                    <Text style={[styles.timeText, { color: semantic.textSecondary }]} numberOfLines={1}>
                      {item.time ? formatTimePretty(item.time) : 'All Day'}
                    </Text>
                  </View>

                  <View style={styles.railCol}>
                    <View
                      style={[
                        styles.nodeDot,
                        {
                          backgroundColor: item.completed
                            ? semantic.success
                            : isOverdue
                              ? semantic.danger
                              : semantic.primary,
                        },
                      ]}
                    />
                    {!isLast && (
                      <View style={[styles.connectorLine, { backgroundColor: semantic.border }]} />
                    )}
                  </View>

                  <Pressable
                    onPress={() => onPressItem(item)}
                    style={({ pressed }) => [
                      styles.activityCard,
                      {
                        backgroundColor: semantic.surfaceSecondary,
                        borderColor: semantic.border,
                      },
                      item.completed && { opacity: 0.72 },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    {item.type === 'task' ? (
                      <Pressable
                        onPress={() => onToggleTask(item.id)}
                        hitSlop={8}
                        style={[
                          styles.checkbox,
                          { borderColor: semantic.textMuted },
                          item.completed && {
                            backgroundColor: semantic.success,
                            borderColor: semantic.success,
                          },
                        ]}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: !!item.completed }}
                      >
                        {item.completed && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                      </Pressable>
                    ) : (
                      <View
                        style={[
                          styles.eventMarker,
                          { backgroundColor: item.color || semantic.eventAccent },
                        ]}
                      />
                    )}

                    <View style={[styles.catIconTile, { backgroundColor: `${catColor}18` }]}>
                      <CatIcon size={15} color={catColor} strokeWidth={2.1} />
                    </View>

                    <View style={styles.textCol}>
                      <Text
                        style={[
                          styles.itemTitle,
                          { color: semantic.textPrimary },
                          item.completed && {
                            textDecorationLine: 'line-through',
                            color: semantic.textMuted,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      {(item.description || item.location || item.category) && (
                        <Text style={[styles.itemSub, { color: semantic.textSecondary }]} numberOfLines={1}>
                          {item.location ? `@ ${item.location}` : item.description || item.category}
                        </Text>
                      )}
                    </View>

                    {!compact && item.priority && (
                      <PriorityBadge priority={item.priority} compact />
                    )}

                    <StatusBadge status={effectiveStatus} overdue={isOverdue} compact />

                    {onDeleteItem && (
                      <Pressable
                        onPress={() => onDeleteItem(item)}
                        hitSlop={8}
                        style={styles.deleteBtn}
                        accessibilityLabel={`Delete ${item.title}`}
                      >
                        <Trash2 size={14} color={semantic.textMuted} />
                      </Pressable>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </AnimatedContainer>
    );
  }
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  countText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  manageText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  timelineList: {
    gap: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 56,
  },
  timeCol: {
    width: 64,
    paddingTop: 14,
    paddingRight: 6,
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  timeColCompact: {
    width: 54,
  },
  timeText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11,
  },
  railCol: {
    width: 18,
    alignItems: 'center',
    paddingTop: 16,
    flexShrink: 0,
  },
  nodeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  connectorLine: {
    width: 1.5,
    flex: 1,
    marginTop: 4,
    marginBottom: -12,
  },
  activityCard: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginBottom: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  eventMarker: {
    width: 4,
    height: 22,
    borderRadius: 2,
    flexShrink: 0,
  },
  catIconTile: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
  },
  itemSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    marginTop: 1,
  },
  deleteBtn: {
    padding: 4,
    flexShrink: 0,
  },
});
