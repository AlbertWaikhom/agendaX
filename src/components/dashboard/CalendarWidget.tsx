import React, { useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { EventItem, TaskItem } from '../../types';
import { getTodayDateString, formatTimePretty } from '../../utils';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface CalendarWidgetProps {
  tasks: TaskItem[];
  events: EventItem[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onOpenCalendar: () => void;
  isMobile?: boolean;
  compact?: boolean;
  fillHeight?: boolean;
  delay?: number;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = React.memo(
  ({
    tasks,
    events,
    selectedDate,
    onSelectDate,
    onOpenCalendar,
    isMobile = false,
    compact = false,
    fillHeight = false,
    delay = 160,
  }) => {
    const { semantic } = useTheme();
    const reduceMotion = useReducedMotion();
    const todayStr = getTodayDateString();

    const initialYear = Number(selectedDate.slice(0, 4)) || new Date().getFullYear();
    const initialMonth = (Number(selectedDate.slice(5, 7)) || new Date().getMonth() + 1) - 1;

    const [viewYear, setViewYear] = useState(initialYear);
    const [viewMonth, setViewMonth] = useState(initialMonth);
    const [expandedMobile, setExpandedMobile] = useState(false);

    const slideAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(1)).current;

    const animateMonthShift = (direction: -1 | 1) => {
      if (reduceMotion) return;
      slideAnim.setValue(direction * 16);
      fadeAnim.setValue(0.45);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    };

    const handlePrevMonth = () => {
      animateMonthShift(-1);
      if (viewMonth === 0) {
        setViewYear((y) => y - 1);
        setViewMonth(11);
      } else {
        setViewMonth((m) => m - 1);
      }
    };

    const handleNextMonth = () => {
      animateMonthShift(1);
      if (viewMonth === 11) {
        setViewYear((y) => y + 1);
        setViewMonth(0);
      } else {
        setViewMonth((m) => m + 1);
      }
    };

    const indicatorsByDate = useMemo(() => {
      const map: Record<string, { hasTask: boolean; hasEvent: boolean; hasAlarm: boolean }> = {};
      tasks.forEach((t) => {
        if (!t.dueDate || t.archived) return;
        const cur = map[t.dueDate] || { hasTask: false, hasEvent: false, hasAlarm: false };
        cur.hasTask = true;
        if (t.reminderEnabled && !t.completed) cur.hasAlarm = true;
        map[t.dueDate] = cur;
      });
      events.forEach((e) => {
        if (!e.date) return;
        const cur = map[e.date] || { hasTask: false, hasEvent: false, hasAlarm: false };
        cur.hasEvent = true;
        if (e.reminderEnabled) cur.hasAlarm = true;
        map[e.date] = cur;
      });
      return map;
    }, [events, tasks]);

    const monthCells = useMemo(() => {
      const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const cells: Array<{ day: number | null; dateStr: string | null }> = [];
      for (let i = 0; i < firstDayOfWeek; i++) cells.push({ day: null, dateStr: null });
      for (let d = 1; d <= daysInMonth; d++) {
        cells.push({ day: d, dateStr: formatDateKey(viewYear, viewMonth, d) });
      }
      while (cells.length % 7 !== 0) cells.push({ day: null, dateStr: null });
      return cells;
    }, [viewMonth, viewYear]);

    const weeklyCells = useMemo(() => {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const anchor = new Date(y || new Date().getFullYear(), (m || 1) - 1, d || 1);
      const start = new Date(anchor);
      start.setDate(anchor.getDate() - anchor.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const cur = new Date(start);
        cur.setDate(start.getDate() + i);
        return {
          day: cur.getDate(),
          dateStr: formatDateKey(cur.getFullYear(), cur.getMonth(), cur.getDate()),
        };
      });
    }, [selectedDate]);

    const selectedActivities = useMemo(() => {
      const dayTasks = tasks
        .filter((t) => !t.archived && t.dueDate === selectedDate)
        .map((t) => ({
          id: `t-${t.id}`,
          title: t.title,
          time: t.dueTime ? formatTimePretty(t.dueTime) : 'Task',
          color: semantic.taskAccent,
        }));
      const dayEvents = events
        .filter((e) => e.date === selectedDate)
        .map((e) => ({
          id: `e-${e.id}`,
          title: e.name,
          time: e.startTime ? formatTimePretty(e.startTime) : 'Event',
          color: semantic.eventAccent,
        }));
      return [...dayEvents, ...dayTasks];
    }, [events, selectedDate, semantic.eventAccent, semantic.taskAccent, tasks]);

    const showCompactWeek = isMobile && !expandedMobile;
    const cellsToRender = showCompactWeek ? weeklyCells : monthCells;

    return (
      <AnimatedContainer delay={delay} compact={compact} fillHeight={fillHeight}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={handlePrevMonth}
            hitSlop={8}
            style={[styles.navBtn, { backgroundColor: semantic.surfaceSecondary }]}
            accessibilityLabel="Previous month"
          >
            <ChevronLeft size={16} color={semantic.textSecondary} />
          </Pressable>

          <Pressable onPress={onOpenCalendar}>
            <Text style={[styles.monthText, { color: semantic.textPrimary }]}>
              {MONTHS[viewMonth]} {viewYear}
            </Text>
          </Pressable>

          <View style={styles.headerRight}>
            {isMobile && (
              <Pressable
                onPress={() => setExpandedMobile((v) => !v)}
                style={[styles.navBtn, { backgroundColor: semantic.taskPastel }]}
                accessibilityLabel={expandedMobile ? 'Collapse to week' : 'Expand month'}
              >
                {expandedMobile ? (
                  <ChevronUp size={14} color={semantic.primary} />
                ) : (
                  <ChevronDown size={14} color={semantic.primary} />
                )}
              </Pressable>
            )}
            <Pressable
              onPress={handleNextMonth}
              hitSlop={8}
              style={[styles.navBtn, { backgroundColor: semantic.surfaceSecondary }]}
              accessibilityLabel="Next month"
            >
              <ChevronRight size={16} color={semantic.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((w, i) => (
            <Text key={`${w}-${i}`} style={[styles.weekdayLabel, { color: semantic.textMuted }]}>
              {w}
            </Text>
          ))}
        </View>

        <Animated.View
          style={[
            styles.grid,
            { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
          ]}
        >
          {cellsToRender.map((cell, idx) => {
            if (!cell.day || !cell.dateStr) {
              return <View key={`empty-${idx}`} style={styles.dayCell} />;
            }

            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;
            const info = indicatorsByDate[cell.dateStr];

            return (
              <Pressable
                key={cell.dateStr}
                onPress={() => onSelectDate(cell.dateStr!)}
                style={styles.dayCell}
                accessibilityRole="button"
                accessibilityLabel={`Select ${cell.dateStr}`}
              >
                <View
                  style={[
                    styles.dayPill,
                    isToday && { backgroundColor: semantic.primary },
                    isSelected &&
                      !isToday && {
                        backgroundColor: semantic.taskPastel,
                        borderWidth: 1.5,
                        borderColor: semantic.primary,
                      },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: semantic.textPrimary },
                      isToday && { color: '#FFFFFF', fontFamily: ThemeTypography.fonts.displayBold },
                      isSelected &&
                        !isToday && {
                          color: semantic.primary,
                          fontFamily: ThemeTypography.fonts.displayBold,
                        },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>

                <View style={styles.dotsRow}>
                  {info?.hasTask && <View style={[styles.dot, { backgroundColor: semantic.taskAccent }]} />}
                  {info?.hasEvent && <View style={[styles.dot, { backgroundColor: semantic.eventAccent }]} />}
                  {info?.hasAlarm && <View style={[styles.dot, { backgroundColor: semantic.alarmAccent }]} />}
                </View>
              </Pressable>
            );
          })}
        </Animated.View>

        <View style={[styles.footerSection, { borderTopColor: semantic.divider }]}>
          {selectedActivities.length > 0 ? (
            <View style={styles.selectedList}>
              {selectedActivities.slice(0, 2).map((act) => (
                <View key={act.id} style={styles.activityItem}>
                  <View style={[styles.activityDot, { backgroundColor: act.color }]} />
                  <Text style={[styles.activityTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                    {act.title}
                  </Text>
                  <Text style={[styles.activityTime, { color: semantic.textSecondary }]}>
                    {act.time}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.noActivitiesText, { color: semantic.textMuted }]}>
              {selectedDate === todayStr ? 'No items today' : `Nothing on ${selectedDate}`}
            </Text>
          )}

          <Pressable
            onPress={onOpenCalendar}
            style={[styles.openFullBtn, { backgroundColor: semantic.eventPastel }]}
          >
            <Text style={[styles.openFullText, { color: semantic.eventAccent }]}>Calendar</Text>
            <ChevronRight size={13} color={semantic.eventAccent} />
          </Pressable>
        </View>
      </AnimatedContainer>
    );
  }
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 2.5,
  },
  dayPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 2,
    height: 5,
    marginTop: 2,
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  footerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 8,
    paddingTop: 10,
    gap: 8,
  },
  selectedList: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activityTitle: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
  },
  activityTime: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 10.5,
  },
  noActivitiesText: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
  },
  openFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  openFullText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
});
