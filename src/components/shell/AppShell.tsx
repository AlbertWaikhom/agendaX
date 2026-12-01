import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useReducedMotion } from '../../hooks/useReducedMotion';

import { CollapsibleSidebar, WorkspaceRouteName } from './CollapsibleSidebar';
import { GlobalHeader } from './GlobalHeader';
import { MobileBottomNav, MobileDrawer } from './MobileNavigation';
import { QuickSearchModal } from '../dashboard/QuickSearchModal';
import { UndoToastBanner } from '../ui/ToastNotification';
import { BackupRestoreModal } from '../../screens/more/BackupRestoreModal';
import { AboutModal } from '../../screens/more/AboutModal';
import { TaskFormModal } from '../tasks/TaskFormModal';
import { EventFormModal } from '../events/EventFormModal';
import { ExpenseFormModal } from '../expenses/ExpenseFormModal';
import { NoteFormModal } from '../notepad/NoteFormModal';
import { UrlFormModal } from '../urls/UrlFormModal';
import { TaskDetailsModal } from '../tasks/TaskDetailsModal';
import { EventDetailsModal } from '../events/EventDetailsModal';
import { NoteDetailsModal } from '../notepad/NoteDetailsModal';
import { EventItem, NoteItem, TaskItem } from '../../types';

interface AppShellProps {
  activeRoute: string;
  onNavigate: (route: WorkspaceRouteName) => void;
  children: React.ReactNode;
}

/**
 * Persistent global workspace shell wrapping all AgendaX pages.
 * Keeps CollapsibleSidebar and GlobalHeader mounted across navigation transitions
 * so only the inner content slot updates when switching suites.
 */
export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  children,
}) => {
  const rootNav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { semantic, isDark } = useTheme();
  const layout = useResponsiveLayout();
  const reduceMotion = useReducedMotion();

  const {
    tasks,
    events,
    expenses,
    urls,
    notes,
    settings,
    updateSettings,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    addEvent,
    updateEvent,
    deleteEvent,
    addExpense,
    addUrl,
    addNote,
    updateNote,
    deleteNote,
    togglePinNote,
  } = useWorkspace();

  // Sidebar collapse state: persisted in settings; tablet portrait defaults collapsed unless expanded
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    settings.sidebarCollapsed !== undefined
      ? Boolean(settings.sidebarCollapsed)
      : layout.isTabletPortrait
  );

  useEffect(() => {
    if (settings.sidebarCollapsed !== undefined) {
      setSidebarCollapsed(Boolean(settings.sidebarCollapsed));
    } else if (layout.isTabletPortrait) {
      setSidebarCollapsed(true);
    }
  }, [layout.isTabletPortrait, settings.sidebarCollapsed]);

  const handleToggleSidebar = () => {
    if (layout.isMobile) {
      setMobileDrawerOpen((v) => !v);
      return;
    }
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    updateSettings({ sidebarCollapsed: next });
  };

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Global Quick Create Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskReminderDefault, setTaskReminderDefault] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [taskDetailsOpen, setTaskDetailsOpen] = useState(false);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [eventDetailsOpen, setEventDetailsOpen] = useState(false);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [urlModalOpen, setUrlModalOpen] = useState(false);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);
  const [noteDetailsOpen, setNoteDetailsOpen] = useState(false);

  const [isOffline, setIsOffline] = useState(
    Platform.OS === 'web' && typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const on = () => setIsOffline(false);
    const off = () => setIsOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Subtle transition ONLY on the inner page content slot when activeRoute changes
  const contentFade = useRef(new Animated.Value(1)).current;
  const contentSlide = useRef(new Animated.Value(0)).current;
  const prevRouteRef = useRef(activeRoute);

  useEffect(() => {
    if (prevRouteRef.current === activeRoute) return;
    prevRouteRef.current = activeRoute;

    if (reduceMotion) {
      contentFade.setValue(1);
      contentSlide.setValue(0);
      return;
    }

    contentFade.setValue(0.65);
    contentSlide.setValue(8);
    Animated.parallel([
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentSlide, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeRoute, contentFade, contentSlide, reduceMotion]);

  const handleQuickCreate = (
    type: 'task' | 'event' | 'expense' | 'note' | 'url' | 'alarm'
  ) => {
    if (type === 'task') {
      setEditingTask(null);
      setTaskReminderDefault(false);
      setTaskModalOpen(true);
    } else if (type === 'alarm') {
      setEditingTask(null);
      setTaskReminderDefault(true);
      setTaskModalOpen(true);
    } else if (type === 'event') {
      setEditingEvent(null);
      setEventModalOpen(true);
    } else if (type === 'expense') {
      setExpenseModalOpen(true);
    } else if (type === 'note') {
      setEditingNote(null);
      setNoteModalOpen(true);
    } else if (type === 'url') {
      setUrlModalOpen(true);
    }
  };

  return (
    <View
      style={[
        styles.shellRoot,
        {
          backgroundColor: semantic.background,
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={semantic.headerBg}
      />

      <View style={styles.mainRow}>
        {/* Persistent Sidebar on Tablet & Desktop */}
        {!layout.isMobile && (
          <CollapsibleSidebar
            activeRoute={activeRoute}
            collapsed={sidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            onNavigate={onNavigate}
            onOpenBackup={() => setBackupOpen(true)}
            onOpenAbout={() => setAboutOpen(true)}
            isOffline={isOffline}
          />
        )}

        {/* Right Workspace Column: Persistent Header + Active Content */}
        <View style={styles.contentColumn}>
          <GlobalHeader
            isMobile={layout.isMobile}
            onToggleSidebarOrDrawer={handleToggleSidebar}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenNotifications={() => rootNav.navigate('Notifications')}
            onOpenBackup={() => setBackupOpen(true)}
            onNavigate={onNavigate}
            onQuickCreate={handleQuickCreate}
          />

          <Animated.View
            style={[
              styles.contentSlot,
              {
                opacity: contentFade,
                transform: [{ translateY: contentSlide }],
              },
            ]}
          >
            {children}
          </Animated.View>

          {/* Bottom Navigation Bar ONLY on Mobile */}
          {layout.isMobile && (
            <MobileBottomNav activeRoute={activeRoute} onNavigate={onNavigate} />
          )}
        </View>
      </View>

      {/* Mobile Navigation Drawer */}
      {layout.isMobile && (
        <MobileDrawer
          visible={mobileDrawerOpen}
          activeRoute={activeRoute}
          onClose={() => setMobileDrawerOpen(false)}
          onNavigate={onNavigate}
          onOpenBackup={() => setBackupOpen(true)}
          onOpenAbout={() => setAboutOpen(true)}
        />
      )}

      {/* Undo Banner */}
      <UndoToastBanner />

      {/* Global Search Overlay */}
      <QuickSearchModal
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        tasks={tasks}
        events={events}
        expenses={expenses}
        urls={urls}
        notes={notes}
        currencySymbol={settings.currencySymbol || '₹'}
        onSelectTask={(task) => {
          setSelectedTask(task);
          setTaskDetailsOpen(true);
        }}
        onSelectEvent={(event) => {
          setSelectedEvent(event);
          setEventDetailsOpen(true);
        }}
        onSelectNote={(note) => {
          setSelectedNote(note);
          setNoteDetailsOpen(true);
        }}
        onSelectExpense={() => onNavigate('Expenses')}
        onSelectUrl={() => onNavigate('URLs')}
      />

      {/* Global Backup & About Modals */}
      <BackupRestoreModal visible={backupOpen} onClose={() => setBackupOpen(false)} />
      <AboutModal visible={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Global Quick-Create & Details Modals */}
      <TaskFormModal
        visible={taskModalOpen}
        initialTask={editingTask}
        initialReminderEnabled={taskReminderDefault}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
          setTaskReminderDefault(false);
        }}
        onSave={(data) => {
          if (editingTask) updateTask({ ...editingTask, ...data });
          else addTask(data);
        }}
      />

      <EventFormModal
        visible={eventModalOpen}
        initialEvent={editingEvent}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={(data) => {
          if (editingEvent) updateEvent({ ...editingEvent, ...data });
          else addEvent(data);
        }}
      />

      <ExpenseFormModal
        visible={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onSave={addExpense}
      />

      <UrlFormModal
        visible={urlModalOpen}
        onClose={() => setUrlModalOpen(false)}
        onSave={addUrl}
      />

      <NoteFormModal
        visible={noteModalOpen}
        initialNote={editingNote}
        onClose={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSave={(data) => {
          if (editingNote) updateNote({ ...editingNote, ...data });
          else addNote(data);
        }}
      />

      <TaskDetailsModal
        visible={taskDetailsOpen}
        task={selectedTask}
        onClose={() => {
          setTaskDetailsOpen(false);
          setSelectedTask(null);
        }}
        onEdit={(task) => {
          setTaskDetailsOpen(false);
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
        onDelete={() => {
          if (selectedTask) {
            deleteTask(selectedTask.id);
            setTaskDetailsOpen(false);
            setSelectedTask(null);
          }
        }}
        onToggleComplete={(id) => {
          toggleTask(id);
          if (selectedTask?.id === id) {
            setSelectedTask({ ...selectedTask, completed: !selectedTask.completed });
          }
        }}
      />

      <EventDetailsModal
        visible={eventDetailsOpen}
        event={selectedEvent}
        onClose={() => {
          setEventDetailsOpen(false);
          setSelectedEvent(null);
        }}
        onEdit={(event) => {
          setEventDetailsOpen(false);
          setEditingEvent(event);
          setEventModalOpen(true);
        }}
        onDelete={() => {
          if (selectedEvent) {
            deleteEvent(selectedEvent.id);
            setEventDetailsOpen(false);
            setSelectedEvent(null);
          }
        }}
      />

      <NoteDetailsModal
        visible={noteDetailsOpen}
        note={selectedNote}
        onClose={() => {
          setNoteDetailsOpen(false);
          setSelectedNote(null);
        }}
        onEdit={(note) => {
          setNoteDetailsOpen(false);
          setEditingNote(note);
          setNoteModalOpen(true);
        }}
        onDelete={(id) => {
          deleteNote(id);
          setNoteDetailsOpen(false);
          setSelectedNote(null);
        }}
        onTogglePin={togglePinNote}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  shellRoot: {
    flex: 1,
  },
  mainRow: {
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
  },
  contentColumn: {
    flex: 1,
    minWidth: 0,
  },
  contentSlot: {
    flex: 1,
    minWidth: 0,
  },
});
