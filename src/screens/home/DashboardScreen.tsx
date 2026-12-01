import React, { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BellRing, CalendarDays, Check, Wallet } from 'lucide-react-native';

import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { ExpenseService } from '../../services/expenseService';
import { TaskService } from '../../services/taskService';
import { getTodayDateString, formatTimePretty } from '../../utils';
import { getTimeOfDayConfig, TimeOfDayPeriod } from '../../utils/timeOfDay';
import { EventItem, NoteItem, TaskItem } from '../../types';

import { GreetingHero } from '../../components/dashboard/GreetingHero';
import { AnimatedStatCard } from '../../components/dashboard/AnimatedStatCard';
import { DailyFocusCard } from '../../components/dashboard/DailyFocusCard';
import { CalendarWidget } from '../../components/dashboard/CalendarWidget';
import { QuickActionPanel } from '../../components/dashboard/QuickActionPanel';
import { ScheduleTimeline, TimelineActivityItem } from '../../components/dashboard/ScheduleTimeline';
import { MonthlyExpenseChart } from '../../components/dashboard/MonthlyExpenseChart';
import { MonthlyOverview } from '../../components/dashboard/MonthlyOverview';
import { TaskProgressChart } from '../../components/dashboard/TaskProgressChart';
import { QuickNotesWidget } from '../../components/dashboard/QuickNotesWidget';
import {
  RecentUrlsWidget,
  UpcomingDeadlinesWidget,
} from '../../components/dashboard/RecentUrlsDeadlinesWidget';
import { ResponsiveDashboardGrid } from '../../components/dashboard/ResponsiveDashboardGrid';
import { AnimatedPage } from '../../components/animations';

import { TaskFormModal } from '../../components/tasks/TaskFormModal';
import { EventFormModal } from '../../components/events/EventFormModal';
import { ExpenseFormModal } from '../../components/expenses/ExpenseFormModal';
import { NoteFormModal } from '../../components/notepad/NoteFormModal';
import { NoteDetailsModal } from '../../components/notepad/NoteDetailsModal';
import { EventDetailsModal } from '../../components/events/EventDetailsModal';
import { TaskDetailsModal } from '../../components/tasks/TaskDetailsModal';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';

import { createDashboardStyles } from './DashboardScreen.styles';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const layout = useResponsiveLayout();
  const { semantic, colors } = useTheme();
  const styles = useMemo(() => createDashboardStyles(layout), [layout]);

  const {
    user,
    tasks,
    events,
    expenses,
    urls,
    notes,
    settings,
    toggleTask,
    addTask,
    updateTask,
    deleteTask,
    addEvent,
    updateEvent,
    deleteEvent,
    addExpense,
    addNote,
    updateNote,
    deleteNote,
    togglePinNote,
    updateSettings,
  } = useWorkspace();

  const todayStr = getTodayDateString();
  const currentMonthKey = todayStr.substring(0, 7);

  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(todayStr);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskModalReminderDefault, setTaskModalReminderDefault] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showEventDetails, setShowEventDetails] = useState(false);

  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showTaskDetails, setShowTaskDetails] = useState(false);

  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [showNoteDetails, setShowNoteDetails] = useState(false);

  const [currentPeriodOverride, setCurrentPeriodOverride] = useState<TimeOfDayPeriod | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    Platform.OS === 'web' && typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    icon?: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
    buttons?: AlertButton[];
  }>({
    visible: false,
    title: '',
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const timeConfig = useMemo(() => {
    const baseConfig = getTimeOfDayConfig(new Date());
    if (!currentPeriodOverride) return baseConfig;
    const mockDate = new Date();
    if (currentPeriodOverride === 'morning') mockDate.setHours(8);
    else if (currentPeriodOverride === 'afternoon') mockDate.setHours(14);
    else if (currentPeriodOverride === 'evening') mockDate.setHours(18);
    else if (currentPeriodOverride === 'night') mockDate.setHours(22);
    return getTimeOfDayConfig(mockDate);
  }, [currentPeriodOverride]);

  const handleCycleWeatherTime = () => {
    const sequence: TimeOfDayPeriod[] = ['morning', 'afternoon', 'evening', 'night'];
    const nextIdx = (sequence.indexOf(timeConfig.period) + 1) % sequence.length;
    setCurrentPeriodOverride(sequence[nextIdx]);
  };

  const formattedTodayDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    []
  );

  const activeTasks = useMemo(() => tasks.filter((t) => !t.archived), [tasks]);
  const taskStats = useMemo(() => TaskService.getStats(activeTasks), [activeTasks]);

  const todayTasks = useMemo(
    () => activeTasks.filter((t) => t.dueDate === todayStr),
    [activeTasks, todayStr]
  );
  const hasTodayTasks = todayTasks.length > 0;
  const focusCompleted = hasTodayTasks ? taskStats.todayCompleted : taskStats.totalCompleted;
  const focusTotal = hasTodayTasks ? taskStats.todayTotal : taskStats.total;
  const focusPending = hasTodayTasks
    ? Math.max(taskStats.todayTotal - taskStats.todayCompleted, 0)
    : taskStats.pending;

  // Weekly comparison vs last week (tasks completed in last 7 days vs prior 7 days)
  const weeklyDelta = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const curWeek = activeTasks.filter((t) => {
      if (!t.completed || !t.completedAt) return false;
      const diff = now - new Date(t.completedAt).getTime();
      return diff >= 0 && diff < 7 * dayMs;
    }).length;
    const prevWeek = activeTasks.filter((t) => {
      if (!t.completed || !t.completedAt) return false;
      const diff = now - new Date(t.completedAt).getTime();
      return diff >= 7 * dayMs && diff < 14 * dayMs;
    }).length;
    if (prevWeek === 0) return null;
    return Math.round(((curWeek - prevWeek) / prevWeek) * 100);
  }, [activeTasks]);

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => e.date >= todayStr)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [events, todayStr]
  );

  const nearestEventLabel = useMemo(() => {
    if (upcomingEvents.length === 0) return 'No upcoming events';
    const next = upcomingEvents[0];
    return `${next.name} · ${formatTimePretty(next.startTime)}`;
  }, [upcomingEvents]);

  const monthlyExpenseTotal = useMemo(
    () => Math.round(ExpenseService.getMonthlyTotal(expenses, currentMonthKey)),
    [expenses, currentMonthKey]
  );

  const miniExpenseBars = useMemo(
    () =>
      ExpenseService.getMonthOverMonthComparison(expenses, currentMonthKey, 4).map(
        (p) => p.total
      ),
    [expenses, currentMonthKey]
  );

  const expenseCategories = useMemo(
    () => ExpenseService.getCategoryBreakdown(expenses, currentMonthKey),
    [expenses, currentMonthKey]
  );

  const activeAlarmsList = useMemo(() => {
    const taskAlarms = activeTasks
      .filter((t) => t.reminderEnabled && !t.completed)
      .map((t) => ({
        sortKey: `${t.dueDate || todayStr} ${t.dueTime || '12:00'}`,
        timeLabel: t.dueTime ? formatTimePretty(t.dueTime) : t.dueDate,
      }));
    const eventAlarms = events
      .filter((e) => e.reminderEnabled && e.date >= todayStr)
      .map((e) => ({
        sortKey: `${e.date} ${e.startTime || '09:00'}`,
        timeLabel: e.startTime ? formatTimePretty(e.startTime) : e.date,
      }));
    return [...taskAlarms, ...eventAlarms].sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );
  }, [activeTasks, events, todayStr]);

  const nextAlarmSubtitle =
    activeAlarmsList.length > 0
      ? `Next: ${activeAlarmsList[0].timeLabel}`
      : 'No active alarms';

  const scheduleItems: TimelineActivityItem[] = useMemo(
    () =>
      [
        ...todayTasks.map((t) => ({
          id: t.id,
          type: 'task' as const,
          title: t.title,
          description: t.description,
          time: t.dueTime,
          category: t.category,
          priority: t.priority,
          status: t.status,
          completed: t.completed,
        })),
        ...events
          .filter((e) => e.date === todayStr)
          .map((e) => ({
            id: e.id,
            type: 'event' as const,
            title: e.name,
            description: e.description,
            time: e.startTime,
            endTime: e.endTime,
            location: e.location,
            color: e.color,
          })),
      ].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')),
    [events, todayStr, todayTasks]
  );

  const currencySymbol = settings.currencySymbol || '₹';

  const openNewTask = (withAlarm = false) => {
    setEditingTask(null);
    setTaskModalReminderDefault(withAlarm);
    setShowTaskModal(true);
  };

  const confirmDeleteTask = (task: TaskItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Task',
      message: `Are you sure you want to delete "${task.title}"?`,
      icon: 'trash-outline',
      iconColor: colors.error,
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteTask(task.id);
            if (selectedTask?.id === task.id) {
              setShowTaskDetails(false);
              setSelectedTask(null);
            }
          },
        },
      ],
    });
  };

  const confirmDeleteEvent = (event: EventItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Event',
      message: `Are you sure you want to delete "${event.name}"?`,
      icon: 'trash-outline',
      iconColor: colors.error,
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteEvent(event.id);
            if (selectedEvent?.id === event.id) {
              setShowEventDetails(false);
              setSelectedEvent(null);
            }
          },
        },
      ],
    });
  };

  const handleScheduleItemPress = (item: TimelineActivityItem) => {
    if (item.type === 'event') {
      const found = events.find((e) => e.id === item.id);
      if (found) {
        setSelectedEvent(found);
        setShowEventDetails(true);
      }
    } else {
      const found = tasks.find((t) => t.id === item.id);
      if (found) {
        setSelectedTask(found);
        setShowTaskDetails(true);
      }
    }
  };

  const handleScheduleItemDelete = (item: TimelineActivityItem) => {
    if (item.type === 'task') {
      const target = tasks.find((t) => t.id === item.id);
      if (target) confirmDeleteTask(target);
    } else {
      const target = events.find((e) => e.id === item.id);
      if (target) confirmDeleteEvent(target);
    }
  };

  const budgetSubLabel =
    settings.monthlyBudget && settings.monthlyBudget > 0
      ? `${Math.round((monthlyExpenseTotal / settings.monthlyBudget) * 100)}% of budget`
      : 'This month';

  const statCards = [
    {
      key: 'tasks',
      title: "Today's Tasks",
      value: taskStats.todayCompleted,
      secondaryValueLabel: `/ ${taskStats.todayTotal}`,
      progressRatio:
        taskStats.todayTotal > 0 ? taskStats.todayCompleted / taskStats.todayTotal : 0,
      accentType: 'tasks' as const,
      icon: <Check size={17} color={semantic.taskAccent} strokeWidth={2.5} />,
      onPress: () => navigation.navigate('Tasks'),
    },
    {
      key: 'events',
      title: 'Upcoming Events',
      value: upcomingEvents.length,
      subtitle: nearestEventLabel,
      accentType: 'events' as const,
      icon: <CalendarDays size={17} color={semantic.eventAccent} strokeWidth={2.2} />,
      onPress: () => navigation.navigate('Events'),
    },
    {
      key: 'expenses',
      title: 'Monthly Expenses',
      value: monthlyExpenseTotal,
      valuePrefix: currencySymbol,
      subtitle: budgetSubLabel,
      miniBars: miniExpenseBars,
      accentType: 'expenses' as const,
      icon: <Wallet size={17} color={semantic.expenseAccent} strokeWidth={2.2} />,
      onPress: () => navigation.navigate('Expenses'),
    },
    {
      key: 'alarms',
      title: 'Active Alarms',
      value: activeAlarmsList.length,
      subtitle: nextAlarmSubtitle,
      accentType: 'alarms' as const,
      icon: <BellRing size={17} color={semantic.alarmAccent} strokeWidth={2.2} />,
      onPress: () => navigation.navigate('Alarms'),
    },
  ];

  const statsSection = (
    <View style={layout.isMobile ? styles.statGrid2x2 : styles.statGridRow4}>
      {statCards.map((card, idx) => (
        <AnimatedStatCard
          key={card.key}
          title={card.title}
          value={card.value}
          valuePrefix={card.valuePrefix}
          secondaryValueLabel={card.secondaryValueLabel}
          subtitle={card.subtitle}
          progressRatio={card.progressRatio}
          miniBars={card.miniBars}
          accentType={card.accentType}
          icon={card.icon}
          delay={60 + idx * 45}
          compact={layout.isMobile}
          onPress={card.onPress}
          style={layout.isMobile ? styles.statCardHalf : styles.statCardQuarter}
        />
      ))}
    </View>
  );

  const focusSection = (
    <DailyFocusCard
      completedTasks={focusCompleted}
      pendingTasks={focusPending}
      overdueTasks={taskStats.overdue}
      totalTasks={focusTotal}
      completionRate={taskStats.progressPercentage}
      weeklyDelta={weeklyDelta}
      hasTodayTasks={hasTodayTasks}
      compact={layout.isMobile}
      onPress={() => navigation.navigate('Tasks')}
    />
  );

  const quickActionsSection = (
    <QuickActionPanel
      isMobile={layout.isMobile}
      compact={layout.isMobile}
      onPressNewTask={() => openNewTask(false)}
      onPressAddExpense={() => setShowExpenseModal(true)}
      onPressNewEvent={() => {
        setEditingEvent(null);
        setShowEventModal(true);
      }}
      onPressNewNote={() => {
        setEditingNote(null);
        setShowNoteModal(true);
      }}
      onPressSetAlarm={() => openNewTask(true)}
    />
  );

  const calendarSection = (
    <CalendarWidget
      tasks={tasks}
      events={events}
      selectedDate={selectedCalendarDate}
      onSelectDate={setSelectedCalendarDate}
      onOpenCalendar={() => navigation.navigate('Events')}
      isMobile={layout.isMobile}
      compact={layout.isMobile}
    />
  );

  const scheduleSection = (
    <ScheduleTimeline
      items={scheduleItems}
      compact={layout.isMobile}
      fillHeight={!layout.isMobile}
      onPressManage={() => navigation.navigate('Tasks')}
      onPressCreateTask={() => openNewTask(false)}
      onPressItem={handleScheduleItemPress}
      onToggleTask={toggleTask}
      onDeleteItem={handleScheduleItemDelete}
    />
  );

  const expensesSection = (
    <MonthlyExpenseChart
      categories={expenseCategories}
      totalSpent={monthlyExpenseTotal}
      monthlyBudget={settings.monthlyBudget}
      currencySymbol={currencySymbol}
      compact={layout.isMobile}
      onSaveBudget={(budget) => updateSettings({ monthlyBudget: budget })}
      onPressAddExpense={() => setShowExpenseModal(true)}
    />
  );

  const overviewSection = (
    <MonthlyOverview
      tasks={activeTasks}
      events={events}
      expenses={expenses}
      currencySymbol={currencySymbol}
      compact={layout.isMobile}
    />
  );

  const progressChartSection = (
    <TaskProgressChart tasks={activeTasks} compact={layout.isMobile} fillHeight={!layout.isMobile} />
  );

  const quickNotesSection = (
    <QuickNotesWidget
      notes={notes}
      compact={layout.isMobile}
      fillHeight={!layout.isMobile}
      onViewAll={() => navigation.navigate('Notepad')}
      onCreateNote={() => {
        setEditingNote(null);
        setShowNoteModal(true);
      }}
      onOpenNote={(note) => {
        setSelectedNote(note);
        setShowNoteDetails(true);
      }}
      onTogglePin={togglePinNote}
      onDeleteNote={deleteNote}
    />
  );

  const deadlinesSection = (
    <UpcomingDeadlinesWidget
      tasks={activeTasks}
      compact={layout.isMobile}
      fillHeight={!layout.isMobile}
      onPressTask={(task) => {
        setSelectedTask(task);
        setShowTaskDetails(true);
      }}
      onViewAll={() => navigation.navigate('Tasks')}
    />
  );

  const urlsSection = (
    <RecentUrlsWidget
      urls={urls}
      compact={layout.isMobile}
      fillHeight={!layout.isMobile}
      onPressUrl={() => navigation.navigate('URLs')}
      onViewAll={() => navigation.navigate('URLs')}
    />
  );

  return (
    <AnimatedPage pageKey="Home" style={[styles.root, { backgroundColor: semantic.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.stage}>
          <GreetingHero
            timeConfig={timeConfig}
            userName={user?.name || 'Friend'}
            formattedDate={formattedTodayDate}
            pendingTasksCount={taskStats.pending}
            upcomingEventsCount={upcomingEvents.length}
            isOffline={isOffline}
            compact={layout.isMobile}
            onPressWeather={handleCycleWeatherTime}
          />

          {statsSection}

          {layout.isSplitLayout ? (
            <>
              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1.55}
                rightFlex={1}
                left={
                  <View style={styles.colStack}>
                    {focusSection}
                    {quickActionsSection}
                  </View>
                }
                right={calendarSection}
              />

              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1.15}
                rightFlex={1}
                left={scheduleSection}
                right={
                  <View style={styles.colStack}>
                    {expensesSection}
                    {overviewSection}
                  </View>
                }
              />

              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1}
                rightFlex={1}
                left={progressChartSection}
                right={quickNotesSection}
              />

              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1}
                rightFlex={1}
                left={deadlinesSection}
                right={urlsSection}
              />
            </>
          ) : layout.isTabletPortrait ? (
            <>
              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1.15}
                rightFlex={1}
                left={focusSection}
                right={calendarSection}
              />
              {quickActionsSection}
              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1}
                rightFlex={1}
                left={scheduleSection}
                right={expensesSection}
              />
              {overviewSection}
              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1}
                rightFlex={1}
                left={progressChartSection}
                right={quickNotesSection}
              />
              <ResponsiveDashboardGrid
                isTwoColumn
                leftFlex={1}
                rightFlex={1}
                left={deadlinesSection}
                right={urlsSection}
              />
            </>
          ) : (
            <>
              {focusSection}
              {quickActionsSection}
              {scheduleSection}
              {calendarSection}
              {expensesSection}
              {overviewSection}
              {progressChartSection}
              {quickNotesSection}
              {deadlinesSection}
              {urlsSection}
            </>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      <TaskFormModal
        visible={showTaskModal}
        initialTask={editingTask}
        initialReminderEnabled={taskModalReminderDefault}
        onClose={() => {
          setShowTaskModal(false);
          setEditingTask(null);
          setTaskModalReminderDefault(false);
        }}
        onSave={(data) => {
          if (editingTask) updateTask({ ...editingTask, ...data });
          else addTask(data);
        }}
        onDelete={() => {
          if (editingTask) confirmDeleteTask(editingTask);
        }}
      />

      <EventFormModal
        visible={showEventModal}
        initialEvent={editingEvent}
        defaultDate={selectedCalendarDate}
        onClose={() => {
          setShowEventModal(false);
          setEditingEvent(null);
        }}
        onSave={(data) => {
          if (editingEvent) updateEvent({ ...editingEvent, ...data });
          else addEvent(data);
        }}
        onDelete={() => {
          if (editingEvent) confirmDeleteEvent(editingEvent);
        }}
      />

      <ExpenseFormModal
        visible={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        onSave={addExpense}
      />

      <NoteFormModal
        visible={showNoteModal}
        initialNote={editingNote}
        onClose={() => {
          setShowNoteModal(false);
          setEditingNote(null);
        }}
        onSave={(data) => {
          if (editingNote) updateNote({ ...editingNote, ...data });
          else addNote(data);
        }}
        onDelete={(id) => {
          deleteNote(id);
          setShowNoteModal(false);
          setEditingNote(null);
        }}
      />

      <EventDetailsModal
        visible={showEventDetails}
        event={selectedEvent}
        onClose={() => {
          setShowEventDetails(false);
          setSelectedEvent(null);
        }}
        onEdit={(event) => {
          setShowEventDetails(false);
          setSelectedEvent(null);
          setEditingEvent(event);
          setShowEventModal(true);
        }}
        onDelete={() => {
          if (selectedEvent) confirmDeleteEvent(selectedEvent);
        }}
      />

      <TaskDetailsModal
        visible={showTaskDetails}
        task={selectedTask}
        onClose={() => {
          setShowTaskDetails(false);
          setSelectedTask(null);
        }}
        onEdit={(task) => {
          setShowTaskDetails(false);
          setSelectedTask(null);
          setEditingTask(task);
          setShowTaskModal(true);
        }}
        onDelete={() => {
          if (selectedTask) confirmDeleteTask(selectedTask);
        }}
        onToggleComplete={(id) => {
          toggleTask(id);
          if (selectedTask?.id === id) {
            setSelectedTask({ ...selectedTask, completed: !selectedTask.completed });
          }
        }}
      />

      <NoteDetailsModal
        visible={showNoteDetails}
        note={selectedNote}
        onClose={() => {
          setShowNoteDetails(false);
          setSelectedNote(null);
        }}
        onEdit={(note) => {
          setShowNoteDetails(false);
          setSelectedNote(null);
          setEditingNote(note);
          setShowNoteModal(true);
        }}
        onDelete={(id) => {
          deleteNote(id);
          setShowNoteDetails(false);
          setSelectedNote(null);
        }}
        onTogglePin={togglePinNote}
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
    </AnimatedPage>
  );
};
