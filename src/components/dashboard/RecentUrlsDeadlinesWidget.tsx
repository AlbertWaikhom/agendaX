import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Clock, ExternalLink, Link2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { TaskItem, UrlItem } from '../../types';
import { formatDatePretty, getDomain, getTodayDateString } from '../../utils';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { PriorityBadge } from '../ui/Badges';

export const UpcomingDeadlinesWidget: React.FC<{
  tasks: TaskItem[];
  compact?: boolean;
  fillHeight?: boolean;
  onPressTask: (task: TaskItem) => void;
  onViewAll: () => void;
}> = React.memo(({ tasks, compact = false, fillHeight = false, onPressTask, onViewAll }) => {
  const { semantic } = useTheme();
  const today = getTodayDateString();

  const deadlines = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed && !t.archived && !!t.dueDate)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [tasks]
  );

  return (
    <AnimatedContainer delay={330} compact={compact} fillHeight={fillHeight}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconBox, { backgroundColor: semantic.alarmPastel }]}>
            <Clock size={16} color={semantic.alarmAccent} strokeWidth={2.2} />
          </View>
          <Text style={[styles.title, { color: semantic.textPrimary }]}>Upcoming Deadlines</Text>
        </View>
        <Pressable onPress={onViewAll} style={styles.linkBtn}>
          <Text style={[styles.linkText, { color: semantic.primary }]}>All Tasks</Text>
          <ChevronRight size={14} color={semantic.primary} />
        </Pressable>
      </View>

      {deadlines.length === 0 ? (
        <Text style={[styles.emptyText, { color: semantic.textMuted }]}>
          No pending deadlines — you are all caught up.
        </Text>
      ) : (
        <View style={styles.list}>
          {deadlines.map((t) => {
            const overdue = t.dueDate < today;
            return (
              <Pressable
                key={t.id}
                onPress={() => onPressTask(t)}
                style={[
                  styles.rowCard,
                  {
                    backgroundColor: semantic.surfaceSecondary,
                    borderColor: semantic.border,
                  },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.rowTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                    {t.title}
                  </Text>
                  <Text
                    style={[
                      styles.rowSub,
                      { color: overdue ? semantic.dangerText : semantic.textSecondary },
                    ]}
                  >
                    {overdue ? `Overdue · ${formatDatePretty(t.dueDate)}` : formatDatePretty(t.dueDate)}
                  </Text>
                </View>
                <PriorityBadge priority={t.priority} compact />
              </Pressable>
            );
          })}
        </View>
      )}
    </AnimatedContainer>
  );
});

export const RecentUrlsWidget: React.FC<{
  urls: UrlItem[];
  compact?: boolean;
  fillHeight?: boolean;
  onPressUrl: (url: UrlItem) => void;
  onViewAll: () => void;
}> = React.memo(({ urls, compact = false, fillHeight = false, onPressUrl, onViewAll }) => {
  const { semantic } = useTheme();
  const recent = useMemo(() => urls.slice(0, 4), [urls]);

  return (
    <AnimatedContainer delay={350} compact={compact} fillHeight={fillHeight}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconBox, { backgroundColor: semantic.urlPastel }]}>
            <Link2 size={16} color={semantic.urlAccent} strokeWidth={2.2} />
          </View>
          <Text style={[styles.title, { color: semantic.textPrimary }]}>Recently Saved URLs</Text>
        </View>
        <Pressable onPress={onViewAll} style={styles.linkBtn}>
          <Text style={[styles.linkText, { color: semantic.primary }]}>View All</Text>
          <ChevronRight size={14} color={semantic.primary} />
        </Pressable>
      </View>

      {recent.length === 0 ? (
        <Text style={[styles.emptyText, { color: semantic.textMuted }]}>
          Save important links, docs, and tools for quick offline reference.
        </Text>
      ) : (
        <View style={styles.list}>
          {recent.map((u) => (
            <Pressable
              key={u.id}
              onPress={() => onPressUrl(u)}
              style={[
                styles.rowCard,
                {
                  backgroundColor: semantic.surfaceSecondary,
                  borderColor: semantic.border,
                },
              ]}
            >
              <View style={[styles.urlDot, { backgroundColor: semantic.urlPastel }]}>
                <ExternalLink size={13} color={semantic.urlAccent} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.rowTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                  {u.title}
                </Text>
                <Text style={[styles.rowSub, { color: semantic.textSecondary }]} numberOfLines={1}>
                  {getDomain(u.url)} · {u.category}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </AnimatedContainer>
  );
});

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconBox: {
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
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  linkText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  emptyText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    paddingVertical: 12,
  },
  list: {
    gap: 8,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  urlDot: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
  },
  rowSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    marginTop: 1,
  },
});
