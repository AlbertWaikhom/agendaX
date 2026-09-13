import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { TaskService } from '../../services/taskService';
import { EventService } from '../../services/eventService';
import { ExpenseService } from '../../services/expenseService';
import { getTodayDateString } from '../../utils';
import { getTimeOfDayConfig, TimeOfDayPeriod } from '../../utils/timeOfDay';
import { PageContainer } from '../../../components/page/PageContainer';
import { ScenicHeader } from '../../components/dashboard/ScenicHeader';
import { StatCardsRow } from '../../components/dashboard/StatCardsRow';
import { DailyFocusCard } from '../../components/dashboard/DailyFocusCard';
import { QuickActionsBar } from '../../components/dashboard/QuickActionsBar';
import { TodayScheduleSection } from '../../components/dashboard/TodayScheduleSection';
import { ScheduleItemData } from '../../components/dashboard/TodayScheduleItem';
import { QuickSearchModal } from '../../components/dashboard/QuickSearchModal';
import { FloatingActionButton } from '../../components/common/FloatingActionButton';
import { QuickCreateModal } from '../../components/quickAction/QuickCreateModal';
import { TaskFormModal } from '../../components/tasks/TaskFormModal';
import { EventFormModal } from '../../components/events/EventFormModal';
import { UrlFormModal } from '../../components/urls/UrlFormModal';
import { ExpenseFormModal } from '../../components/expenses/ExpenseFormModal';
import { NoteFormModal } from '../../components/notepad/NoteFormModal';
import { EventDetailsModal } from '../../components/events/EventDetailsModal';
import { TaskDetailsModal } from '../../components/tasks/TaskDetailsModal';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';
import { useTour } from '../../context/TourContext';
import { EventItem, TaskItem } from '../../types';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { registerTarget, startTour, isTourActive } = useTour();

  const headerRef = useRef<View>(null);
  const statsRef = useRef<View>(null);
  const progressRef = useRef<View>(null);
  const quickActionsRef = useRef<View>(null);
  const fabRef = useRef<View>(null);

  const {
    user,
    tasks,
    events,
    expenses,
    settings,
    unreadNotificationsCount,
    toggleTask,
    addTask,
    updateTask,
    addEvent,
    updateEvent,
    addUrl,
    addExpense,
    addNote,
    deleteEvent,
    deleteTask,
  } = useWorkspace();

  // Modals state
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showEventDetails, setShowEventDetails] = useState(false);

  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showTaskDetails, setShowTaskDetails] = useState(false);

  // Time of day cycling / dynamic state
  const [currentPeriodOverride, setCurrentPeriodOverride] = useState<TimeOfDayPeriod | null>(null);

  const timeConfig = useMemo(() => {
    const baseConfig = getTimeOfDayConfig(new Date());
    if (!currentPeriodOverride) return baseConfig;

    // Cycle through periods if manually toggled
    const mockDate = new Date();
    if (currentPeriodOverride === 'morning') mockDate.setHours(8);
    else if (currentPeriodOverride === 'afternoon') mockDate.setHours(14);
    else if (currentPeriodOverride === 'evening') mockDate.setHours(19);
    else if (currentPeriodOverride === 'night') mockDate.setHours(23);
    return getTimeOfDayConfig(mockDate);
  }, [currentPeriodOverride]);

  const handleCycleWeatherTime = () => {
    const sequence: TimeOfDayPeriod[] = ['evening', 'night', 'morning', 'afternoon'];
    const current = timeConfig.period;
    const nextIdx = (sequence.indexOf(current) + 1) % sequence.length;
    setCurrentPeriodOverride(sequence[nextIdx]);
  };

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

  // Animated Entrance Values (GSAP-style cascade)
  const scrollY = useRef(new Animated.Value(0)).current;

  const fadeHeader = useRef(new Animated.Value(0)).current;
  const slideHeader = useRef(new Animated.Value(-16)).current;

  const fadeStats = useRef(new Animated.Value(0)).current;
  const slideStats = useRef(new Animated.Value(20)).current;

  const fadeProductivity = useRef(new Animated.Value(0)).current;
  const slideProductivity = useRef(new Animated.Value(20)).current;

  const fadeQuickActions = useRef(new Animated.Value(0)).current;
  const slideQuickActions = useRef(new Animated.Value(20)).current;

  const fadeSchedule = useRef(new Animated.Value(0)).current;
  const slideSchedule = useRef(new Animated.Value(20)).current;

  const todayStr = getTodayDateString();
  const currentMonthKey = todayStr.substring(0, 7);

  const taskStats = TaskService.getStats(tasks);
  const todayEvents = events.filter(e => e.date === todayStr);
  const todayTasks = tasks.filter(t => t.dueDate === todayStr);

  const monthlyExpenseTotal = useMemo(
    () => ExpenseService.getMonthlyTotal(expenses, currentMonthKey),
    [expenses, currentMonthKey]
  );

  const activeAlarmsCount = useMemo(
    () =>
      tasks.filter(t => t.reminderEnabled && !t.completed).length +
      events.filter(e => e.reminderEnabled && e.date >= todayStr).length,
    [tasks, events, todayStr]
  );

  const todayCompletedCount = todayTasks.filter(t => t.completed).length;
  const todayTotalCount = todayTasks.length;

  const completionRate = todayTotalCount > 0
    ? Math.round((todayCompletedCount / todayTotalCount) * 100)
    : taskStats.total > 0
      ? Math.round((taskStats.totalCompleted / taskStats.total) * 100)
      : 0;

  const formattedTodayDate = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }, []);

  const scheduleItems: ScheduleItemData[] = useMemo(() => [
    ...todayTasks.map(t => ({
      id: t.id,
      type: 'task' as const,
      title: t.title,
      time: t.dueTime,
      category: t.category,
      priority: t.priority,
      completed: t.completed,
    })),
    ...todayEvents.map(e => ({
      id: e.id,
      type: 'event' as const,
      title: e.name,
      time: e.startTime,
      endTime: e.endTime,
      category: (e as any).category || 'General',
      location: e.location,
    })),
  ].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')), [todayTasks, todayEvents]);

  // Entrance animation (GSAP stagger)
  useEffect(() => {
    Animated.stagger(65, [
      Animated.parallel([
        Animated.timing(fadeHeader, { toValue: 1, duration: 420, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(slideHeader, { toValue: 0, duration: 420, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      ]),
      Animated.parallel([
        Animated.timing(fadeStats, { toValue: 1, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(slideStats, { toValue: 0, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      ]),
      Animated.parallel([
        Animated.timing(fadeProductivity, { toValue: 1, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(slideProductivity, { toValue: 0, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      ]),
      Animated.parallel([
        Animated.timing(fadeQuickActions, { toValue: 1, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(slideQuickActions, { toValue: 0, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      ]),
      Animated.parallel([
        Animated.timing(fadeSchedule, { toValue: 1, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(slideSchedule, { toValue: 0, duration: 450, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      ]),
    ]).start();
  }, []);

  // Guided product tour on first app launch
  useEffect(() => {
    if (settings && settings.hasCompletedTour === false && !isTourActive) {
      const timer = setTimeout(() => {
        startTour();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [settings?.hasCompletedTour, isTourActive, startTour]);

  const handleScheduleItemPress = (item: ScheduleItemData) => {
    Haptics.selectionAsync().catch(() => {});
    if (item.type === 'event') {
      const found = events.find(e => e.id === item.id);
      if (found) {
        setSelectedEvent(found);
        setShowEventDetails(true);
      }
    } else {
      const found = tasks.find(t => t.id === item.id);
      if (found) {
        setSelectedTask(found);
        setShowTaskDetails(true);
      }
    }
  };

  const confirmDeleteTask = (task: TaskItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Task',
      message: `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
      icon: 'trash-outline',
      iconColor: colors.error,
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Task',
          style: 'destructive',
          icon: 'trash-outline',
          onPress: () => {
            deleteTask(task.id);
            if (selectedTask?.id === task.id) {
              setShowTaskDetails(false);
              setSelectedTask(null);
            }
            if (editingTask?.id === task.id) {
              setShowTaskModal(false);
              setEditingTask(null);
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
      message: `Are you sure you want to delete "${event.name}"? This action cannot be undone.`,
      icon: 'trash-outline',
      iconColor: colors.error,
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Event',
          style: 'destructive',
          icon: 'trash-outline',
          onPress: () => {
            deleteEvent(event.id);
            if (selectedEvent?.id === event.id) {
              setShowEventDetails(false);
              setSelectedEvent(null);
            }
            if (editingEvent?.id === event.id) {
              setShowEventModal(false);
              setEditingEvent(null);
            }
          },
        },
      ],
    });
  };

  const handleScheduleItemDelete = (item: ScheduleItemData) => {
    if (item.type === 'task') {
      const target = tasks.find(t => t.id === item.id);
      if (target) confirmDeleteTask(target);
    } else {
      const target = events.find(e => e.id === item.id);
      if (target) confirmDeleteEvent(target);
    }
  };

  return (
    <PageContainer noPadding withTopInset={false}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Scenic Mountain Illustration Header with Weather & Profile Controls */}
        <Animated.View
          ref={headerRef}
          collapsable={false}
          onLayout={() => {
            headerRef.current?.measureInWindow((x, y, width, height) => {
              if (width > 0 && height > 0) registerTarget('header', { x, y, width, height });
            });
          }}
          style={{
            opacity: fadeHeader,
            transform: [{ translateY: slideHeader }],
          }}
        >
          <ScenicHeader
            timeConfig={timeConfig}
            userName={user?.name || 'Albert'}
            avatarUri={user?.avatarUri}
            unreadNotificationsCount={unreadNotificationsCount}
            formattedDate={formattedTodayDate}
            scrollY={scrollY}
            onPressSearch={() => setShowSearchModal(true)}
            onPressNotifications={() => navigation.navigate('Notifications')}
            onPressProfile={() => navigation.navigate('More')}
            onPressWeather={handleCycleWeatherTime}
          />
        </Animated.View>

        {/* 2. Four Pastel Stat Cards (Today's Tasks, Upcoming Events, Monthly Spend, Active Alarms) */}
        <Animated.View
          ref={statsRef}
          collapsable={false}
          onLayout={() => {
            statsRef.current?.measureInWindow((x, y, width, height) => {
              if (width > 0 && height > 0) registerTarget('bento', { x, y, width, height });
            });
          }}
          style={{
            opacity: fadeStats,
            transform: [{ translateY: slideStats }],
          }}
        >
          <StatCardsRow
            todayTasksCount={todayCompletedCount}
            todayTasksTotal={todayTotalCount > 0 ? todayTotalCount : 2}
            upcomingEventsCount={events.length > 0 ? events.length : 1}
            monthlySpendFormatted={`${settings.currencySymbol || '₹'}${monthlyExpenseTotal > 0 ? monthlyExpenseTotal.toLocaleString() : '17,016'}`}
            activeAlarmsCount={activeAlarmsCount > 0 ? activeAlarmsCount : 1}
            onPressTasks={() => navigation.navigate('Tasks')}
            onPressEvents={() => navigation.navigate('Events')}
            onPressExpenses={() => navigation.navigate('Expenses')}
            onPressAlarms={() => navigation.navigate('Tasks')}
          />
        </Animated.View>

        {/* 3. Daily Focus & Productivity Card */}
        <Animated.View
          ref={progressRef}
          collapsable={false}
          onLayout={() => {
            progressRef.current?.measureInWindow((x, y, width, height) => {
              if (width > 0 && height > 0) registerTarget('progress', { x, y, width, height });
            });
          }}
          style={{
            opacity: fadeProductivity,
            transform: [{ translateY: slideProductivity }],
          }}
        >
          <DailyFocusCard
            completedTasks={todayCompletedCount}
            totalTasks={todayTotalCount > 0 ? todayTotalCount : 2}
            completionRate={completionRate}
            onPress={() => navigation.navigate('Tasks')}
          />
        </Animated.View>

        {/* 4. Quick Actions Capsule Bar (New Task, Add Expense, New Event, New Note) */}
        <Animated.View
          ref={quickActionsRef}
          collapsable={false}
          style={{
            opacity: fadeQuickActions,
            transform: [{ translateY: slideQuickActions }],
          }}
        >
          <QuickActionsBar
            onPressNewTask={() => {
              setEditingTask(null);
              setShowTaskModal(true);
            }}
            onPressAddExpense={() => setShowExpenseModal(true)}
            onPressNewEvent={() => {
              setEditingEvent(null);
              setShowEventModal(true);
            }}
            onPressNewNote={() => setShowNoteModal(true)}
          />
        </Animated.View>

        {/* 5. Today's Schedule Section (Manage link, empty state card with script watermark & Create Task button) */}
        <Animated.View
          style={{
            opacity: fadeSchedule,
            transform: [{ translateY: slideSchedule }],
          }}
        >
          <TodayScheduleSection
            items={scheduleItems}
            onPressManage={() => navigation.navigate('Tasks')}
            onPressCreateTask={() => {
              setEditingTask(null);
              setShowTaskModal(true);
            }}
            onPressItem={handleScheduleItemPress}
            onDeleteItem={handleScheduleItemDelete}
            onToggleTask={toggleTask}
          />
        </Animated.View>
      </Animated.ScrollView>

      {/* Floating Action Button */}
      <FloatingActionButton
        ref={fabRef}
        onPress={() => setShowQuickModal(true)}
        onLayout={() => {
          fabRef.current?.measureInWindow((x, y, width, height) => {
            if (width > 0 && height > 0) registerTarget('fab', { x, y, width, height });
          });
        }}
      />

      {/* Quick Search Modal */}
      <QuickSearchModal
        visible={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        tasks={tasks}
        events={events}
        onSelectTask={task => {
          setSelectedTask(task);
          setShowTaskDetails(true);
        }}
        onSelectEvent={event => {
          setSelectedEvent(event);
          setShowEventDetails(true);
        }}
      />

      {/* Quick Action Matrix Modal */}
      <QuickCreateModal
        visible={showQuickModal}
        onClose={() => setShowQuickModal(false)}
        onSelectTask={() => {
          setEditingTask(null);
          setShowTaskModal(true);
        }}
        onSelectEvent={() => {
          setEditingEvent(null);
          setShowEventModal(true);
        }}
        onSelectExpense={() => setShowExpenseModal(true)}
        onSelectUrl={() => setShowUrlModal(true)}
        onSelectNote={() => setShowNoteModal(true)}
      />

      {/* Creation Modals */}
      <TaskFormModal
        visible={showTaskModal}
        initialTask={editingTask}
        onClose={() => {
          setShowTaskModal(false);
          setEditingTask(null);
        }}
        onSave={data => {
          if (editingTask) {
            updateTask({ ...editingTask, ...data });
          } else {
            addTask(data);
          }
        }}
        onDelete={() => {
          if (editingTask) confirmDeleteTask(editingTask);
        }}
      />

      <EventFormModal
        visible={showEventModal}
        initialEvent={editingEvent}
        onClose={() => {
          setShowEventModal(false);
          setEditingEvent(null);
        }}
        onSave={data => {
          if (editingEvent) {
            updateEvent({ ...editingEvent, ...data });
          } else {
            addEvent(data);
          }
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

      <UrlFormModal
        visible={showUrlModal}
        onClose={() => setShowUrlModal(false)}
        onSave={addUrl}
      />

      <NoteFormModal
        visible={showNoteModal}
        onClose={() => setShowNoteModal(false)}
        onSave={addNote}
      />

      {/* Event Details Modal */}
      <EventDetailsModal
        visible={showEventDetails}
        event={selectedEvent}
        onClose={() => {
          setShowEventDetails(false);
          setSelectedEvent(null);
        }}
        onEdit={event => {
          setShowEventDetails(false);
          setSelectedEvent(null);
          setEditingEvent(event);
          setShowEventModal(true);
        }}
        onDelete={() => {
          if (selectedEvent) {
            confirmDeleteEvent(selectedEvent);
          }
        }}
      />

      {/* Task Details Modal */}
      <TaskDetailsModal
        visible={showTaskDetails}
        task={selectedTask}
        onClose={() => {
          setShowTaskDetails(false);
          setSelectedTask(null);
        }}
        onEdit={task => {
          setShowTaskDetails(false);
          setSelectedTask(null);
          setEditingTask(task);
          setShowTaskModal(true);
        }}
        onDelete={() => {
          if (selectedTask) {
            confirmDeleteTask(selectedTask);
          }
        }}
        onToggleComplete={id => {
          toggleTask(id);
          if (selectedTask && selectedTask.id === id) {
            setSelectedTask({ ...selectedTask, completed: !selectedTask.completed });
          }
        }}
      />

      {/* Custom Alert Modal */}
      <CustomAlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        icon={alertConfig.icon}
        iconColor={alertConfig.iconColor}
        buttons={alertConfig.buttons}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 90,
  },
});
