import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Bell, BellOff, BellRing, CalendarDays, CheckSquare, Plus, Repeat } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { ThemeTypography } from '../../theme';
import { formatDatePretty, formatTimePretty } from '../../utils';
import { PageHeader, SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage, AnimatedGradientButton } from '../../components/animations';
import { AnimatedContainer } from '../../components/planora/AnimatedContainer';
import { EmptyState } from '../../components/dashboard/EmptyState';
import { TaskDrawer } from '../../components/tasks/TaskDrawer';

export const AlarmsScreen: React.FC = () => {
  const { semantic } = useTheme();
  const layout = useResponsiveLayout();
  const { tasks, events, updateTask, updateEvent, addTask, triggerTestNotification, settings } =
    useWorkspace();

  const [tab, setTab] = useState<'active' | 'disabled' | 'all'>('active');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const alarmItems = useMemo(() => {
    const tAlarms = tasks
      .filter((t) => !t.archived && !t.completed && (t.reminderEnabled || t.dueTime))
      .map((t) => ({
        id: t.id,
        kind: 'task' as const,
        title: t.title,
        date: t.dueDate,
        time: t.dueTime || '12:00',
        enabled: Boolean(t.reminderEnabled),
        repeat: t.repeat || 'none',
        raw: t,
      }));

    const eAlarms = events.map((e) => ({
      id: e.id,
      kind: 'event' as const,
      title: e.name,
      date: e.date,
      time: e.startTime,
      enabled: Boolean(e.reminderEnabled),
      repeat: e.repeat || 'none',
      raw: e,
    }));

    return [...tAlarms, ...eAlarms].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
  }, [events, tasks]);

  const filtered = useMemo(() => {
    if (tab === 'active') return alarmItems.filter((a) => a.enabled);
    if (tab === 'disabled') return alarmItems.filter((a) => !a.enabled);
    return alarmItems;
  }, [alarmItems, tab]);

  const toggleAlarm = async (item: (typeof alarmItems)[number], nextVal: boolean) => {
    if (item.kind === 'task') {
      await updateTask({
        ...item.raw,
        reminderEnabled: nextVal,
        reminderTime: nextVal ? item.raw.reminderTime || '30_min_before' : 'none',
      });
    } else {
      await updateEvent({
        ...item.raw,
        reminderEnabled: nextVal,
        reminderTime: nextVal ? item.raw.reminderTime || '30_min_before' : 'none',
      });
    }
  };

  return (
    <AnimatedPage pageKey="Alarms" style={[styles.root, { backgroundColor: semantic.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.isMobile ? 14 : 24 },
        ]}
      >
        <View style={styles.stage}>
          <PageHeader
            title="Alarms & Reminders"
            subtitle={`${alarmItems.filter((a) => a.enabled).length} active reminders · Offline local scheduling`}
            rightContent={
              <View style={styles.headerActions}>
                <Pressable
                  onPress={() => triggerTestNotification(settings.reminderSound)}
                  style={[styles.secondaryBtn, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
                >
                  <Bell size={15} color={semantic.alarmAccent} />
                  <Text style={[styles.secondaryText, { color: semantic.textPrimary }]}>Test Alert</Text>
                </Pressable>
                <AnimatedGradientButton
                  title="Set Alarm"
                  icon={<Plus size={15} color="#FFFFFF" strokeWidth={2.5} />}
                  colors={['#E05265', '#EF6575']}
                  compact
                  onPress={() => setDrawerOpen(true)}
                />
              </View>
            }
          />

          <SegmentedControl
            value={tab}
            onChange={setTab}
            moduleKey="alarms"
            options={[
              { id: 'active', label: 'Active', count: alarmItems.filter((a) => a.enabled).length },
              { id: 'disabled', label: 'Disabled', count: alarmItems.filter((a) => !a.enabled).length },
              { id: 'all', label: 'All Scheduled', count: alarmItems.length },
            ]}
          />

          <AnimatedContainer delay={80}>
            {filtered.length === 0 ? (
              <EmptyState
                icon={<BellOff size={22} color={semantic.alarmAccent} />}
                title="No alarms in this view"
                subtitle="Enable reminders on any task or event to receive local offline alerts."
                actionLabel="Set Alarm"
                onAction={() => setDrawerOpen(true)}
                accentColor={semantic.alarmAccent}
              />
            ) : (
              <View style={styles.list}>
                {filtered.map((item) => (
                  <View
                    key={`${item.kind}-${item.id}`}
                    style={[
                      styles.alarmRow,
                      {
                        backgroundColor: semantic.surfaceSecondary,
                        borderColor: semantic.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconBox,
                        {
                          backgroundColor: item.enabled
                            ? semantic.alarmPastel
                            : semantic.surfaceMuted,
                        },
                      ]}
                    >
                      {item.kind === 'task' ? (
                        <CheckSquare
                          size={17}
                          color={item.enabled ? semantic.alarmAccent : semantic.textMuted}
                        />
                      ) : (
                        <CalendarDays
                          size={17}
                          color={item.enabled ? semantic.eventAccent : semantic.textMuted}
                        />
                      )}
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.alarmTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <View style={styles.metaRow}>
                        <Text style={[styles.metaText, { color: semantic.textSecondary }]}>
                          {formatDatePretty(item.date)} · {formatTimePretty(item.time)}
                        </Text>
                        {item.repeat !== 'none' && (
                          <View style={[styles.repeatPill, { backgroundColor: semantic.taskPastel }]}>
                            <Repeat size={10} color={semantic.primary} />
                            <Text style={[styles.repeatText, { color: semantic.primary }]}>
                              {item.repeat}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <Switch
                      value={item.enabled}
                      onValueChange={(v) => toggleAlarm(item, v)}
                    />
                  </View>
                ))}
              </View>
            )}
          </AnimatedContainer>
        </View>
      </ScrollView>

      <TaskDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSave={(data) => addTask({ ...data, reminderEnabled: true })}
      />
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 18, paddingBottom: 36 },
  stage: { width: '100%', maxWidth: 1200, alignSelf: 'center', gap: 14 },
  headerActions: { flexDirection: 'row', gap: 8 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  primaryText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13, color: '#FFFFFF' },
  list: { gap: 10 },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
  },
  iconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  alarmTitle: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  metaText: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12 },
  repeatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  repeatText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 10.5 },
});
