import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, CheckCircle2, Clock, Loader } from 'lucide-react-native';
import { Priority, TaskStatus } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';

export const StatusBadge: React.FC<{
  status: TaskStatus;
  overdue?: boolean;
  compact?: boolean;
}> = React.memo(({ status, overdue = false, compact = false }) => {
  const { semantic, isDark } = useTheme();

  if (overdue && status !== 'completed') {
    return (
      <View
        style={[
          styles.badge,
          compact && styles.badgeCompact,
          { backgroundColor: semantic.dangerBg, borderColor: `${semantic.danger}40` },
        ]}
      >
        <AlertCircle size={12} color={semantic.dangerText} strokeWidth={2.2} />
        <Text style={[styles.text, { color: semantic.dangerText }]}>Overdue</Text>
      </View>
    );
  }

  if (status === 'completed') {
    return (
      <View
        style={[
          styles.badge,
          compact && styles.badgeCompact,
          { backgroundColor: semantic.successBg, borderColor: `${semantic.success}40` },
        ]}
      >
        <CheckCircle2 size={12} color={semantic.successText} strokeWidth={2.2} />
        <Text style={[styles.text, { color: semantic.successText }]}>Completed</Text>
      </View>
    );
  }

  if (status === 'in_progress') {
    return (
      <View
        style={[
          styles.badge,
          compact && styles.badgeCompact,
          {
            backgroundColor: isDark ? 'rgba(67,121,222,0.18)' : '#EAF2FF',
            borderColor: `${semantic.secondary}40`,
          },
        ]}
      >
        <Loader size={12} color={semantic.secondary} strokeWidth={2.2} />
        <Text style={[styles.text, { color: semantic.secondary }]}>In Progress</Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
      ]}
    >
      <Clock size={12} color={semantic.textSecondary} strokeWidth={2.2} />
      <Text style={[styles.text, { color: semantic.textSecondary }]}>Pending</Text>
    </View>
  );
});

export const PriorityBadge: React.FC<{
  priority: Priority;
  compact?: boolean;
}> = React.memo(({ priority, compact = false }) => {
  const { semantic } = useTheme();

  const config =
    priority === 'high'
      ? { label: 'High', bg: semantic.dangerBg, fg: semantic.dangerText, dot: semantic.danger }
      : priority === 'medium'
        ? { label: 'Medium', bg: semantic.warningBg, fg: semantic.warningText, dot: semantic.warning }
        : { label: 'Low', bg: semantic.successBg, fg: semantic.successText, dot: semantic.success };

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        { backgroundColor: config.bg, borderColor: `${config.dot}35` },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: config.dot }]} />
      <Text style={[styles.text, { color: config.fg }]}>{config.label}</Text>
    </View>
  );
});

const CATEGORY_PALETTE: Record<string, { color: string; lightBg: string }> = {
  work: { color: '#635BDB', lightBg: '#EEF0FF' },
  personal: { color: '#4379DE', lightBg: '#EAF2FF' },
  project: { color: '#9B6BE8', lightBg: '#F3EEFE' },
  health: { color: '#27BF91', lightBg: '#E7F9F3' },
  finance: { color: '#0891B2', lightBg: '#E6F7FA' },
  general: { color: '#68758B', lightBg: '#F0F4FA' },
};

export function getCategoryAccent(category?: string): { color: string; lightBg: string } {
  const key = (category || 'general').toLowerCase();
  return CATEGORY_PALETTE[key] || { color: '#635BDB', lightBg: '#EEF0FF' };
}

export const CategoryBadge: React.FC<{
  category: string;
  compact?: boolean;
}> = React.memo(({ category, compact = false }) => {
  const { isDark } = useTheme();
  const accent = getCategoryAccent(category);

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        {
          backgroundColor: isDark ? `${accent.color}24` : accent.lightBg,
          borderColor: `${accent.color}38`,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: accent.color }]} />
      <Text style={[styles.text, { color: accent.color }]} numberOfLines={1}>
        {category}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeCompact: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
});
