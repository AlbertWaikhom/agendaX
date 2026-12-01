import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Sparkles } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { ProgressRing } from '../ui/ProgressRing';

interface DailyFocusCardProps {
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  totalTasks: number;
  completionRate: number;
  weeklyDelta?: number | null;
  hasTodayTasks?: boolean;
  compact?: boolean;
  fillHeight?: boolean;
  delay?: number;
  onPress: () => void;
}

function getMotivation(pct: number): string {
  if (pct >= 100) return 'All tasks completed. Great work!';
  if (pct >= 75) return 'Almost there! Finish strong.';
  if (pct >= 50) return 'Halfway there. Keep going!';
  if (pct > 0) return "You're off to a great start.";
  return "Let's make today count.";
}

export const DailyFocusCard: React.FC<DailyFocusCardProps> = React.memo(
  ({
    completedTasks,
    pendingTasks,
    overdueTasks,
    totalTasks,
    completionRate,
    weeklyDelta = null,
    hasTodayTasks = true,
    compact = false,
    fillHeight = false,
    delay = 120,
    onPress,
  }) => {
    const { semantic } = useTheme();
    const clampedPct = Math.max(0, Math.min(100, Math.round(completionRate)));

    return (
      <AnimatedContainer delay={delay} compact={compact} fillHeight={fillHeight}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.title, { color: semantic.textPrimary }]}>
              Daily Productivity
            </Text>
            <Text style={[styles.subtitle, { color: semantic.textSecondary }]}>
              {hasTodayTasks
                ? `${completedTasks} of ${totalTasks} today's tasks complete`
                : totalTasks > 0
                  ? `${completedTasks} of ${totalTasks} workspace tasks complete`
                  : 'No tasks scheduled today'}
            </Text>
          </View>

          <Pressable
            onPress={onPress}
            style={[styles.viewLink, { backgroundColor: semantic.taskPastel }]}
          >
            <Text style={[styles.viewLinkText, { color: semantic.primary }]}>Tasks</Text>
            <ChevronRight size={14} color={semantic.primary} />
          </Pressable>
        </View>

        <View style={styles.bodyRow}>
          <ProgressRing
            percentage={clampedPct}
            size={compact ? 84 : 96}
            strokeWidth={9}
            color={clampedPct >= 100 ? semantic.success : semantic.primary}
            label="Daily"
          />

          <View style={styles.metricsCol}>
            <View style={styles.statPillsRow}>
              <View style={[styles.miniStat, { backgroundColor: semantic.successBg }]}>
                <Text style={[styles.miniNum, { color: semantic.successText }]}>
                  {completedTasks}
                </Text>
                <Text style={[styles.miniLbl, { color: semantic.successText }]}>Completed</Text>
              </View>

              <View style={[styles.miniStat, { backgroundColor: semantic.taskPastel }]}>
                <Text style={[styles.miniNum, { color: semantic.primary }]}>
                  {pendingTasks}
                </Text>
                <Text style={[styles.miniLbl, { color: semantic.primary }]}>Pending</Text>
              </View>

              <View style={[styles.miniStat, { backgroundColor: semantic.dangerBg }]}>
                <Text style={[styles.miniNum, { color: semantic.dangerText }]}>
                  {overdueTasks}
                </Text>
                <Text style={[styles.miniLbl, { color: semantic.dangerText }]}>Overdue</Text>
              </View>
            </View>

            <View
              style={[
                styles.motivationBar,
                {
                  backgroundColor: semantic.surfaceSecondary,
                  borderColor: semantic.border,
                },
              ]}
            >
              <Sparkles size={14} color={semantic.warning} />
              <Text style={[styles.motivationText, { color: semantic.textPrimary }]} numberOfLines={1}>
                {getMotivation(clampedPct)}
              </Text>
              {weeklyDelta !== null && (
                <Text
                  style={[
                    styles.weeklyText,
                    { color: weeklyDelta >= 0 ? semantic.successText : semantic.textSecondary },
                  ]}
                >
                  {weeklyDelta >= 0 ? `+${weeklyDelta}%` : `${weeklyDelta}%`} vs last wk
                </Text>
              )}
            </View>
          </View>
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
    gap: 10,
    marginBottom: 14,
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  subtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    marginTop: 2,
  },
  viewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  viewLinkText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  metricsCol: {
    flex: 1,
    minWidth: 0,
    gap: 10,
  },
  statPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  miniStat: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  miniNum: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 17,
  },
  miniLbl: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 10.5,
    marginTop: 1,
  },
  motivationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  motivationText: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  weeklyText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
});
