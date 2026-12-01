import React, { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { EventFilter, EventService } from '../../services/eventService';
import { EventItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { formatDatePretty, formatTimePretty, getTodayDateString } from '../../utils';

import { PageLockGuard } from '../../components/security/PageLockGuard';
import { PageHeader, SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage } from '../../components/animations';
import { AnimatedContainer } from '../../components/planora/AnimatedContainer';
import { CalendarWidget } from '../../components/dashboard/CalendarWidget';
import { ResponsiveDashboardGrid } from '../../components/dashboard/ResponsiveDashboardGrid';
import { EmptyState } from '../../components/dashboard/EmptyState';
import { EventFormModal } from '../../components/events/EventFormModal';
import { EventDetailsModal } from '../../components/events/EventDetailsModal';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';

export const EventsScreen: React.FC = () => {
  const { semantic, colors, isDark } = useTheme();
  const layout = useResponsiveLayout();
  const { tasks, events, addEvent, updateEvent, deleteEvent } = useWorkspace();

  const todayStr = getTodayDateString();
  const [filter, setFilter] = useState<EventFilter>('upcoming');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dateFilterActive, setDateFilterActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [viewingEvent, setViewingEvent] = useState<EventItem | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    icon?: any;
    iconColor?: string;
    buttons: AlertButton[];
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const summary = useMemo(() => {
    const todayCount = events.filter((e) => e.date === todayStr).length;
    const weekEnd = new Date();
    weekEnd.setDate(weekEnd.getDate() + 7);
    const weekEndStr = weekEnd.toISOString().split('T')[0];
    const weekCount = events.filter((e) => e.date >= todayStr && e.date <= weekEndStr).length;
    const remindersCount = events.filter((e) => e.reminderEnabled && e.date >= todayStr).length;
    return { todayCount, weekCount, remindersCount };
  }, [events, todayStr]);

  const nextUpcoming = useMemo(() => EventService.getNextUpcomingEvent(events), [events]);

  const displayedEvents = useMemo(() => {
    let base = dateFilterActive
      ? EventService.getEventsForDate(events, selectedDate)
      : EventService.filterEvents(events, filter, searchQuery);

    if (dateFilterActive && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      base = base.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          (e.location && e.location.toLowerCase().includes(q)) ||
          (e.description && e.description.toLowerCase().includes(q))
      );
    }

    return [...base].sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [dateFilterActive, events, filter, searchQuery, selectedDate]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    displayedEvents.forEach((ev) => {
      const existing = map.get(ev.date) || [];
      existing.push(ev);
      map.set(ev.date, existing);
    });
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [displayedEvents]);

  const handleSave = async (data: any) => {
    if (editingEvent) {
      await updateEvent({
        ...editingEvent,
        ...data,
      });
    } else {
      await addEvent(data);
    }
    setShowFormModal(false);
    setEditingEvent(null);
  };

  const confirmDeleteEvent = (ev: EventItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Event',
      message: `Remove "${ev.name}" scheduled for ${formatDatePretty(ev.date)}?`,
      icon: 'trash-outline',
      iconColor: semantic.danger,
      buttons: [
        {
          text: 'Delete',
          style: 'destructive',
          icon: 'trash',
          onPress: () => {
            deleteEvent(ev.id);
            setShowDetailsModal(false);
            setShowFormModal(false);
            setViewingEvent(null);
            setEditingEvent(null);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setShowFormModal(true);
  };

  const openEditModal = (ev: EventItem) => {
    setShowDetailsModal(false);
    setViewingEvent(null);
    setEditingEvent(ev);
    setShowFormModal(true);
  };

  const handleOpenDetails = (ev: EventItem) => {
    setViewingEvent(ev);
    setShowDetailsModal(true);
  };

  const filterOptions: Array<{ id: EventFilter; label: string; count: number }> = [
    { id: 'upcoming', label: 'Upcoming', count: events.filter((e) => e.date >= todayStr).length },
    { id: 'today', label: 'Today', count: summary.todayCount },
    { id: 'this_week', label: '7 Days', count: summary.weekCount },
    { id: 'all', label: 'All', count: events.length },
  ];

  const renderEventCard = (ev: EventItem) => {
    const accent = ev.color || semantic.eventAccent;
    const isToday = ev.date === todayStr;

    return (
      <Pressable
        key={ev.id}
        onPress={() => handleOpenDetails(ev)}
        style={({ pressed }) => [
          styles.eventCard,
          {
            backgroundColor: semantic.surface,
            borderColor: semantic.border,
            opacity: pressed ? 0.94 : 1,
          },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={[styles.eventRail, { backgroundColor: accent }]} />

        <View style={styles.eventTimeCol}>
          <Text style={[styles.eventStartTime, { color: semantic.textPrimary }]}>
            {formatTimePretty(ev.startTime)}
          </Text>
          {!!ev.endTime && (
            <Text style={[styles.eventEndTime, { color: semantic.textMuted }]}>
              {formatTimePretty(ev.endTime)}
            </Text>
          )}
          {isToday && (
            <View style={[styles.todayPill, { backgroundColor: semantic.eventPastel }]}>
              <Text style={[styles.todayPillText, { color: semantic.eventAccent }]}>Today</Text>
            </View>
          )}
        </View>

        <View style={styles.eventBody}>
          <View style={styles.eventTitleRow}>
            <Text style={[styles.eventTitle, { color: semantic.textPrimary }]} numberOfLines={2}>
              {ev.name}
            </Text>
            <View style={styles.eventQuickBtns}>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  openEditModal(ev);
                }}
                hitSlop={8}
                style={[styles.miniIconBtn, { backgroundColor: semantic.surfaceSecondary }]}
              >
                <Pencil size={13} color={semantic.textSecondary} />
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  confirmDeleteEvent(ev);
                }}
                hitSlop={8}
                style={[styles.miniIconBtn, { backgroundColor: semantic.dangerBg }]}
              >
                <Trash2 size={13} color={semantic.danger} />
              </Pressable>
            </View>
          </View>

          {!!ev.description && (
            <Text style={[styles.eventDesc, { color: semantic.textSecondary }]} numberOfLines={2}>
              {ev.description}
            </Text>
          )}

          <View style={styles.eventMetaRow}>
            {!!ev.location && (
              <View style={[styles.metaChip, { backgroundColor: semantic.surfaceSecondary }]}>
                <MapPin size={11} color={semantic.eventAccent} />
                <Text style={[styles.metaChipText, { color: semantic.textSecondary }]} numberOfLines={1}>
                  {ev.location}
                </Text>
              </View>
            )}

            {ev.reminderEnabled && (
              <View style={[styles.metaChip, { backgroundColor: semantic.alarmPastel }]}>
                <Bell size={11} color={semantic.alarmAccent} />
                <Text style={[styles.metaChipText, { color: semantic.alarmAccent }]}>Reminder</Text>
              </View>
            )}

            {ev.repeat && ev.repeat !== 'none' && (
              <View style={[styles.metaChip, { backgroundColor: semantic.taskPastel }]}>
                <Repeat size={11} color={semantic.primary} />
                <Text style={[styles.metaChipText, { color: semantic.primary }]}>
                  {ev.repeat}
                </Text>
              </View>
            )}

            {!!ev.url && (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  Linking.openURL(ev.url!);
                }}
                style={[styles.metaChip, { backgroundColor: semantic.urlPastel }]}
              >
                <ExternalLink size={11} color={semantic.urlAccent} />
                <Text style={[styles.metaChipText, { color: semantic.urlAccent }]}>Open link</Text>
              </Pressable>
            )}
          </View>
        </View>

        {!!ev.imageUri && (
          <Image source={{ uri: ev.imageUri }} style={styles.eventThumb} resizeMode="cover" />
        )}
      </Pressable>
    );
  };

  return (
    <AnimatedPage pageKey="Events" style={[styles.root, { backgroundColor: semantic.background }]}>
      <PageLockGuard pageId="Events" pageTitle="Calendar & Events">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: layout.isMobile ? 14 : 24 },
          ]}
        >
          <View style={styles.stage}>
            <PageHeader
              title="Calendar & Events"
              subtitle={`${events.length} scheduled • ${summary.todayCount} happening today`}
              rightContent={
                <View style={styles.headerActionsRow}>
                  {dateFilterActive && (
                    <Pressable
                      onPress={() => setDateFilterActive(false)}
                      style={[
                        styles.clearDateBtn,
                        { backgroundColor: semantic.eventPastel, borderColor: semantic.eventAccent },
                      ]}
                    >
                      <Text style={[styles.clearDateText, { color: semantic.eventAccent }]}>
                        {formatDatePretty(selectedDate)}
                      </Text>
                      <X size={13} color={semantic.eventAccent} />
                    </Pressable>
                  )}

                  <Pressable onPress={openCreateModal} style={styles.newBtnWrap}>
                    <LinearGradient
                      colors={['#4379DE', '#635BDB']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.newBtn}
                    >
                      <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
                      <Text style={styles.newBtnText}>New Event</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              }
            />

            {/* Top Overview Cards */}
            <View style={styles.overviewGrid}>
              <AnimatedContainer
                style={[styles.summaryCard, { backgroundColor: semantic.eventPastel }]}
                borderColor={`${semantic.eventAccent}35`}
                padding={14}
                delay={30}
              >
                <View style={styles.summaryTop}>
                  <Text style={[styles.summaryLabel, { color: semantic.textSecondary }]}>Today</Text>
                  <CalendarDays size={16} color={semantic.eventAccent} />
                </View>
                <Text style={[styles.summaryValue, { color: semantic.eventAccent }]}>
                  {summary.todayCount}
                </Text>
                <Text style={[styles.summaryHint, { color: semantic.textSecondary }]}>
                  Events scheduled today
                </Text>
              </AnimatedContainer>

              <AnimatedContainer
                style={[styles.summaryCard, { backgroundColor: semantic.taskPastel }]}
                borderColor={`${semantic.primary}35`}
                padding={14}
                delay={60}
              >
                <View style={styles.summaryTop}>
                  <Text style={[styles.summaryLabel, { color: semantic.textSecondary }]}>
                    Next 7 Days
                  </Text>
                  <Clock size={16} color={semantic.primary} />
                </View>
                <Text style={[styles.summaryValue, { color: semantic.primary }]}>
                  {summary.weekCount}
                </Text>
                <Text style={[styles.summaryHint, { color: semantic.textSecondary }]}>
                  Upcoming this week
                </Text>
              </AnimatedContainer>

              <AnimatedContainer
                style={[styles.summaryCard, { backgroundColor: semantic.alarmPastel }]}
                borderColor={`${semantic.alarmAccent}35`}
                padding={14}
                delay={90}
              >
                <View style={styles.summaryTop}>
                  <Text style={[styles.summaryLabel, { color: semantic.textSecondary }]}>
                    Reminders
                  </Text>
                  <Bell size={16} color={semantic.alarmAccent} />
                </View>
                <Text style={[styles.summaryValue, { color: semantic.alarmAccent }]}>
                  {summary.remindersCount}
                </Text>
                <Text style={[styles.summaryHint, { color: semantic.textSecondary }]}>
                  Active event alerts
                </Text>
              </AnimatedContainer>
            </View>

            {/* Filter + Search Toolbar */}
            <View style={styles.toolbarRow}>
              <View style={{ flex: layout.isMobile ? undefined : 0 }}>
                <SegmentedControl
                  options={filterOptions}
                  value={filter}
                  moduleKey="events"
                  onChange={(val) => {
                    setDateFilterActive(false);
                    setFilter(val);
                  }}
                  scrollable={layout.isMobile}
                />
              </View>

              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                <Search size={15} color={semantic.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search events, location, notes..."
                  placeholderTextColor={semantic.textMuted}
                  style={[styles.searchInput, { color: semantic.textPrimary }]}
                />
                {!!searchQuery && (
                  <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                    <X size={14} color={semantic.textMuted} />
                  </Pressable>
                )}
              </View>
            </View>

            {/* Two-Column Split: Timeline Left + Interactive Calendar Right */}
            <ResponsiveDashboardGrid
              isTwoColumn={!layout.isMobile}
              leftFlex={1.45}
              rightFlex={1}
              left={
                <View style={styles.timelineCol}>
                  {groupedByDate.length === 0 ? (
                    <AnimatedContainer padding={24}>
                      <EmptyState
                        icon={<CalendarDays size={22} color={semantic.eventAccent} />}
                        title={
                          dateFilterActive
                            ? `No events on ${formatDatePretty(selectedDate)}`
                            : 'No matching events'
                        }
                        subtitle="Schedule a meeting, deadline, or reminder to see it on your timeline."
                        actionLabel="Schedule Event"
                        onAction={openCreateModal}
                      />
                    </AnimatedContainer>
                  ) : (
                    groupedByDate.map((group) => (
                      <View key={group.date} style={styles.dateGroup}>
                        <View style={styles.dateGroupHeader}>
                          <View
                            style={[
                              styles.dateDot,
                              {
                                backgroundColor:
                                  group.date === todayStr ? semantic.eventAccent : semantic.border,
                              },
                            ]}
                          />
                          <Text
                            style={[
                              styles.dateGroupTitle,
                              {
                                color:
                                  group.date === todayStr
                                    ? semantic.eventAccent
                                    : semantic.textPrimary,
                              },
                            ]}
                          >
                            {group.date === todayStr
                              ? `Today • ${formatDatePretty(group.date)}`
                              : formatDatePretty(group.date)}
                          </Text>
                          <View
                            style={[styles.dateCountPill, { backgroundColor: semantic.surfaceSecondary }]}
                          >
                            <Text style={[styles.dateCountText, { color: semantic.textSecondary }]}>
                              {group.items.length}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.groupList}>{group.items.map(renderEventCard)}</View>
                      </View>
                    ))
                  )}
                </View>
              }
              right={
                <View style={styles.sideCol}>
                  <CalendarWidget
                    tasks={tasks}
                    events={events}
                    selectedDate={selectedDate}
                    onSelectDate={(d) => {
                      setSelectedDate(d);
                      setDateFilterActive(true);
                    }}
                    onOpenCalendar={() => setDateFilterActive(false)}
                    compact={false}
                    delay={120}
                  />

                  <AnimatedContainer delay={160} padding={16}>
                    <View style={styles.spotlightHeader}>
                      <Sparkles size={15} color={semantic.eventAccent} />
                      <Text style={[styles.spotlightTitle, { color: semantic.textPrimary }]}>
                        Next Up
                      </Text>
                    </View>
                    {nextUpcoming ? (
                      <Pressable
                        onPress={() => handleOpenDetails(nextUpcoming)}
                        style={[
                          styles.spotlightBox,
                          {
                            backgroundColor: semantic.eventPastel,
                            borderColor: `${semantic.eventAccent}35`,
                          },
                        ]}
                      >
                        <Text
                          style={[styles.spotlightName, { color: semantic.textPrimary }]}
                          numberOfLines={1}
                        >
                          {nextUpcoming.name}
                        </Text>
                        <Text style={[styles.spotlightMeta, { color: semantic.eventAccent }]}>
                          {formatDatePretty(nextUpcoming.date)} •{' '}
                          {formatTimePretty(nextUpcoming.startTime)}
                        </Text>
                        {!!nextUpcoming.location && (
                          <Text
                            style={[styles.spotlightLoc, { color: semantic.textSecondary }]}
                            numberOfLines={1}
                          >
                            {nextUpcoming.location}
                          </Text>
                        )}
                        <View style={styles.spotlightMore}>
                          <Text style={[styles.spotlightMoreText, { color: semantic.eventAccent }]}>
                            View details
                          </Text>
                          <ChevronRight size={14} color={semantic.eventAccent} />
                        </View>
                      </Pressable>
                    ) : (
                      <Text style={[styles.emptySpotlight, { color: semantic.textMuted }]}>
                        No upcoming events scheduled yet.
                      </Text>
                    )}
                  </AnimatedContainer>
                </View>
              }
            />
          </View>
        </ScrollView>

        <EventFormModal
          visible={showFormModal}
          initialEvent={editingEvent}
          onClose={() => {
            setShowFormModal(false);
            setEditingEvent(null);
          }}
          onSave={handleSave}
          onDelete={() => {
            if (editingEvent) confirmDeleteEvent(editingEvent);
          }}
        />

        <EventDetailsModal
          visible={showDetailsModal}
          event={viewingEvent}
          onClose={() => {
            setShowDetailsModal(false);
            setViewingEvent(null);
          }}
          onEdit={openEditModal}
          onDelete={() => {
            if (viewingEvent) confirmDeleteEvent(viewingEvent);
          }}
        />

        <CustomAlertModal
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          icon={alertConfig.icon}
          iconColor={alertConfig.iconColor}
          buttons={alertConfig.buttons}
          onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
        />
      </PageLockGuard>
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 20, paddingBottom: 40 },
  stage: {
    width: '100%',
    maxWidth: 1380,
    alignSelf: 'center',
    gap: 16,
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  clearDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
  },
  clearDateText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  newBtnWrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  newBtnText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    minWidth: 170,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  summaryValue: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 24,
  },
  summaryHint: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    marginTop: 2,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  searchBox: {
    flex: 1,
    minWidth: 220,
    maxWidth: 380,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  timelineCol: {
    gap: 16,
  },
  sideCol: {
    gap: 16,
  },
  dateGroup: {
    gap: 10,
  },
  dateGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  dateGroupTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14.5,
  },
  dateCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  dateCountText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
  groupList: {
    gap: 10,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    overflow: 'hidden',
  },
  eventRail: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  eventTimeCol: {
    width: 72,
    paddingLeft: 4,
    gap: 3,
  },
  eventStartTime: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  eventEndTime: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
  },
  todayPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
  },
  todayPillText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10,
  },
  eventBody: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  eventTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventTitle: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
  },
  eventQuickBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventDesc: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  eventMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: 190,
  },
  metaChipText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  eventThumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
  },
  spotlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  spotlightTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
  },
  spotlightBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  spotlightName: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
  },
  spotlightMeta: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  spotlightLoc: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
  },
  spotlightMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 6,
  },
  spotlightMoreText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12,
  },
  emptySpotlight: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
  },
});
