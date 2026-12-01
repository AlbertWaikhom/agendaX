import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Archive,
  CalendarDays,
  CheckCheck,
  CheckSquare,
  Columns3,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { TaskCategories } from '../../constants/categories';
import { TaskGroupBy, TaskService, TaskSort, TaskFilter } from '../../services/taskService';
import { Priority, TaskItem, TaskStatus, TaskViewMode } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { getTodayDateString } from '../../utils';

import { PageLockGuard } from '../../components/security/PageLockGuard';
import { PageHeader, SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage, AnimatedCard } from '../../components/animations';
import { AnimatedEntrance } from '../../components/planora/AnimatedEntrance';
import { getCategoryAccent } from '../../components/ui/Badges';
import { EmptyState } from '../../components/dashboard/EmptyState';
import { CalendarWidget } from '../../components/dashboard/CalendarWidget';
import { TaskTable, TaskGroupBucket } from '../../components/tasks/TaskTable';
import { KanbanBoard } from '../../components/tasks/KanbanBoard';
import { TaskDrawer } from '../../components/tasks/TaskDrawer';
import { TaskDetailsModal } from '../../components/tasks/TaskDetailsModal';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';

export const TasksScreen: React.FC = () => {
  const { semantic, colors, isDark } = useTheme();
  const layout = useResponsiveLayout();
  const {
    tasks,
    events,
    settings,
    updateSettings,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    duplicateTask,
    archiveTask,
    toggleTaskPin,
    bulkCompleteTasks,
    bulkDeleteTasks,
    reorderTasks,
  } = useWorkspace();

  const todayStr = getTodayDateString();

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPriority, setSelectedPriority] = useState<Priority | 'All'>('All');
  const [selectedProject, setSelectedProject] = useState<string>('All');
  const [sortBy, setSortBy] = useState<TaskSort>('dueDate');
  const [groupBy, setGroupBy] = useState<TaskGroupBy>('project');
  const [viewMode, setViewMode] = useState<TaskViewMode>(settings.preferredTaskView || 'list');

  const [rawSearch, setRawSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(rawSearch), 160);
    return () => clearTimeout(t);
  }, [rawSearch]);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [calendarDate, setCalendarDate] = useState(todayStr);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [drawerDefaults, setDrawerDefaults] = useState<{
    dueDate?: string;
    project?: string;
    category?: string;
  }>({});

  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    icon?: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
    buttons?: AlertButton[];
  }>({ visible: false, title: '' });

  const handleChangeViewMode = (mode: TaskViewMode) => {
    setViewMode(mode);
    updateSettings({ preferredTaskView: mode });
  };

  const activeTasks = useMemo(() => tasks.filter((t) => !t.archived), [tasks]);
  const stats = useMemo(() => TaskService.getStats(tasks), [tasks]);

  const projectsList = useMemo(() => {
    const set = new Set<string>();
    activeTasks.forEach((t) => {
      if (t.project) set.add(t.project);
    });
    return ['All', ...Array.from(set)];
  }, [activeTasks]);

  const displayedTasks = useMemo(() => {
    const filtered = TaskService.filterTasks(
      tasks,
      filter,
      debouncedSearch,
      selectedCategory,
      selectedPriority,
      selectedProject
    );
    return TaskService.sortTasks(filtered, sortBy);
  }, [debouncedSearch, filter, selectedCategory, selectedPriority, selectedProject, sortBy, tasks]);

  const groupedBuckets: TaskGroupBucket[] = useMemo(() => {
    if (groupBy === 'none') {
      return displayedTasks.length > 0
        ? [{ key: 'all', label: 'All Tasks', color: semantic.primary, tasks: displayedTasks }]
        : [];
    }

    const map = new Map<string, TaskItem[]>();
    displayedTasks.forEach((t) => {
      let key = 'General';
      if (groupBy === 'category') key = t.category || 'General';
      else if (groupBy === 'project') key = t.project || 'Personal Backlog';
      else if (groupBy === 'milestone') key = t.milestone || 'No Milestone';
      else if (groupBy === 'priority') key = `${t.priority.charAt(0).toUpperCase() + t.priority.slice(1)} Priority`;
      else if (groupBy === 'status') {
        const s = TaskService.getEffectiveStatus(t);
        key = s === 'completed' ? 'Completed' : s === 'in_progress' ? 'In Progress' : 'Pending';
      } else if (groupBy === 'dueDate') {
        key = t.dueDate || 'No Due Date';
      }
      const list = map.get(key) || [];
      list.push(t);
      map.set(key, list);
    });

    return Array.from(map.entries()).map(([key, list]) => ({
      key,
      label: key,
      color: getCategoryAccent(key).color,
      tasks: list,
    }));
  }, [displayedTasks, groupBy, semantic.primary]);

  const tabs: Array<{ id: TaskFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Tasks', count: activeTasks.length },
    { id: 'today', label: 'Today', count: stats.todayTotal },
    { id: 'upcoming', label: 'Upcoming', count: activeTasks.filter((t) => !t.completed && t.dueDate > todayStr).length },
    { id: 'in_progress', label: 'In Progress', count: stats.inProgress },
    { id: 'completed', label: 'Completed', count: stats.totalCompleted },
    { id: 'overdue', label: 'Overdue', count: stats.overdue },
    { id: 'archived', label: 'Archived', count: tasks.filter((t) => t.archived).length },
  ];

  const overviewCards = [
    { label: 'Total Tasks', value: stats.total, bg: semantic.taskPastel, color: semantic.primary },
    { label: 'Pending', value: stats.pending, bg: semantic.surfaceSecondary, color: semantic.textPrimary },
    { label: 'In Progress', value: stats.inProgress, bg: semantic.eventPastel, color: semantic.eventAccent },
    { label: 'Completed', value: stats.totalCompleted, bg: semantic.expensePastel, color: semantic.successText },
    { label: 'Overdue', value: stats.overdue, bg: semantic.alarmPastel, color: semantic.dangerText },
  ];

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const confirmDelete = (task: TaskItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Task',
      message: `Delete "${task.title}"? You can undo right after deleting.`,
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
              setDetailsOpen(false);
              setSelectedTask(null);
            }
          },
        },
      ],
    });
  };

  const handleMoveTask = (id: string, dir: -1 | 1) => {
    const ids = displayedTasks.map((t) => t.id);
    const idx = ids.indexOf(id);
    if (idx < 0) return;
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= ids.length) return;
    const nextIds = [...ids];
    const tmp = nextIds[idx];
    nextIds[idx] = nextIds[swapIdx];
    nextIds[swapIdx] = tmp;
    reorderTasks(nextIds);
  };

  const calendarDayTasks = useMemo(
    () => displayedTasks.filter((t) => t.dueDate === calendarDate),
    [calendarDate, displayedTasks]
  );

  return (
    <AnimatedPage pageKey="Tasks" style={[styles.root, { backgroundColor: semantic.background }]}>
      <PageLockGuard pageId="Tasks" pageTitle="Tasks & Schedule">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: layout.isMobile ? 14 : 24 },
          ]}
        >
          <View style={styles.stage}>
            <PageHeader
              title="My Tasks"
              subtitle={`${stats.pending} pending · ${stats.totalCompleted} completed · ${stats.progressPercentage}% daily focus`}
              rightContent={
                <Pressable
                  onPress={() => {
                    setEditingTask(null);
                    setDrawerDefaults({});
                    setDrawerOpen(true);
                  }}
                  style={[styles.newTaskBtn, { backgroundColor: semantic.primary }]}
                >
                  <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
                  <Text style={styles.newTaskBtnText}>New Task</Text>
                </Pressable>
              }
            />

            {/* 5 Overview Summary Cards */}
            <ScrollView
              horizontal={layout.isMobile}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={layout.isMobile ? styles.overviewScroll : styles.overviewRow}
            >
              {overviewCards.map((c, idx) => (
                <AnimatedCard
                  key={c.label}
                  index={idx}
                  backgroundColor={c.bg}
                  padding={13}
                  radius={14}
                  style={[
                    { flex: layout.isMobile ? undefined : 1 },
                    layout.isMobile && styles.overviewCardMobile,
                  ]}
                >
                  <Text style={[styles.overviewVal, { color: c.color }]}>{c.value}</Text>
                  <Text style={[styles.overviewLbl, { color: semantic.textSecondary }]}>
                    {c.label}
                  </Text>
                </AnimatedCard>
              ))}
            </ScrollView>

            {/* Navigation Tabs */}
            <AnimatedEntrance delay={110} offsetY={10}>
              <SegmentedControl
                options={tabs}
                value={filter}
                onChange={setFilter}
                moduleKey="tasks"
                scrollable
              />
            </AnimatedEntrance>

            {/* Compact Toolbar */}
            <AnimatedEntrance delay={160} offsetY={10}>
            <View
              style={[
                styles.toolbar,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
              ]}
            >
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <Search size={15} color={semantic.textMuted} />
                <TextInput
                  value={rawSearch}
                  onChangeText={setRawSearch}
                  placeholder="Search tasks, projects, tags..."
                  placeholderTextColor={semantic.textMuted}
                  style={[styles.searchInput, { color: semantic.textPrimary }]}
                />
                {!!rawSearch && (
                  <Pressable onPress={() => setRawSearch('')} hitSlop={8}>
                    <X size={14} color={semantic.textMuted} />
                  </Pressable>
                )}
              </View>

              {/* View Selector */}
              <View style={[styles.viewSwitch, { backgroundColor: semantic.surfaceSecondary }]}>
                {(
                  [
                    { id: 'list', label: 'List', Icon: List },
                    { id: 'kanban', label: 'Kanban', Icon: Columns3 },
                    { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
                  ] as const
                ).map((v) => {
                  const active = viewMode === v.id;
                  const IconComp = v.Icon;
                  return (
                    <Pressable
                      key={v.id}
                      onPress={() => handleChangeViewMode(v.id)}
                      style={[
                        styles.viewBtn,
                        active && { backgroundColor: semantic.surface, ...(isDark ? {} : ThemeShadows.sm) },
                      ]}
                    >
                      <IconComp size={14} color={active ? semantic.primary : semantic.textSecondary} />
                      {!layout.isCompactMobile && (
                        <Text
                          style={[
                            styles.viewBtnText,
                            { color: active ? semantic.primary : semantic.textSecondary },
                          ]}
                        >
                          {v.label}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
            </AnimatedEntrance>

            {/* Secondary Filter, Sort, Group By & Multi-Select Row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subToolbar}
            >
              {/* Category Cycle */}
              <Pressable
                onPress={() => {
                  const list = ['All', ...TaskCategories.map((c) => c.id)];
                  setSelectedCategory(list[(list.indexOf(selectedCategory) + 1) % list.length]);
                }}
                style={[styles.pillFilter, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
              >
                <Text style={[styles.pillText, { color: semantic.textPrimary }]}>
                  Category: {selectedCategory}
                </Text>
              </Pressable>

              {/* Priority Cycle */}
              <Pressable
                onPress={() => {
                  const list: Array<Priority | 'All'> = ['All', 'high', 'medium', 'low'];
                  setSelectedPriority(list[(list.indexOf(selectedPriority) + 1) % list.length]);
                }}
                style={[styles.pillFilter, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
              >
                <Text style={[styles.pillText, { color: semantic.textPrimary }]}>
                  Priority: {selectedPriority}
                </Text>
              </Pressable>

              {/* Project Cycle */}
              {projectsList.length > 1 && (
                <Pressable
                  onPress={() => {
                    setSelectedProject(
                      projectsList[(projectsList.indexOf(selectedProject) + 1) % projectsList.length]
                    );
                  }}
                  style={[styles.pillFilter, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
                >
                  <Text style={[styles.pillText, { color: semantic.textPrimary }]}>
                    Project: {selectedProject}
                  </Text>
                </Pressable>
              )}

              {/* Sort Cycle */}
              <Pressable
                onPress={() => {
                  const list: TaskSort[] = ['dueDate', 'priority', 'createdAt', 'title', 'custom'];
                  setSortBy(list[(list.indexOf(sortBy) + 1) % list.length]);
                }}
                style={[styles.pillFilter, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
              >
                <Text style={[styles.pillText, { color: semantic.textPrimary }]}>
                  Sort: {sortBy}
                </Text>
              </Pressable>

              {/* Group By Cycle */}
              <Pressable
                onPress={() => {
                  const list: TaskGroupBy[] = ['project', 'category', 'milestone', 'priority', 'status', 'dueDate', 'none'];
                  setGroupBy(list[(list.indexOf(groupBy) + 1) % list.length]);
                }}
                style={[styles.pillFilter, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
              >
                <Text style={[styles.pillText, { color: semantic.textPrimary }]}>
                  Group: {groupBy}
                </Text>
              </Pressable>

              {/* Multi-Select Toggle */}
              <Pressable
                onPress={() => {
                  setSelectionMode((v) => !v);
                  setSelectedIds(new Set());
                }}
                style={[
                  styles.pillFilter,
                  {
                    backgroundColor: selectionMode ? semantic.taskPastel : semantic.surface,
                    borderColor: selectionMode ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <CheckSquare size={13} color={selectionMode ? semantic.primary : semantic.textSecondary} />
                <Text
                  style={[
                    styles.pillText,
                    { color: selectionMode ? semantic.primary : semantic.textPrimary },
                  ]}
                >
                  {selectionMode ? `Selected (${selectedIds.size})` : 'Select'}
                </Text>
              </Pressable>

              {/* Archive completed shortcut */}
              {stats.totalCompleted > 0 && filter !== 'archived' && (
                <Pressable
                  onPress={async () => {
                    const completedIds = activeTasks.filter((t) => t.completed).map((t) => t.id);
                    for (const id of completedIds) {
                      await archiveTask(id, true);
                    }
                  }}
                  style={[styles.pillFilter, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
                >
                  <Archive size={13} color={semantic.textSecondary} />
                  <Text style={[styles.pillText, { color: semantic.textSecondary }]}>
                    Archive Completed
                  </Text>
                </Pressable>
              )}
            </ScrollView>

            {/* Bulk Action Bar */}
            {selectionMode && selectedIds.size > 0 && (
              <View style={[styles.bulkBar, { backgroundColor: semantic.sidebar }]}>
                <Text style={styles.bulkText}>{selectedIds.size} selected</Text>
                <View style={styles.bulkBtns}>
                  <Pressable
                    onPress={async () => {
                      await bulkCompleteTasks(Array.from(selectedIds));
                      setSelectionMode(false);
                      setSelectedIds(new Set());
                    }}
                    style={[styles.bulkBtn, { backgroundColor: semantic.success }]}
                  >
                    <CheckCheck size={14} color="#FFFFFF" />
                    <Text style={styles.bulkBtnText}>Complete</Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      await bulkDeleteTasks(Array.from(selectedIds));
                      setSelectionMode(false);
                      setSelectedIds(new Set());
                    }}
                    style={[styles.bulkBtn, { backgroundColor: semantic.danger }]}
                  >
                    <Trash2 size={14} color="#FFFFFF" />
                    <Text style={styles.bulkBtnText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Main Task Workspace View */}
            {displayedTasks.length === 0 && viewMode !== 'calendar' ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                <EmptyState
                  icon={<CheckSquare size={24} color={semantic.primary} />}
                  title="No matching tasks"
                  subtitle="Create a new task or adjust your filters to organize your work."
                  actionLabel="New Task"
                  onAction={() => {
                    setEditingTask(null);
                    setDrawerDefaults({});
                    setDrawerOpen(true);
                  }}
                />
              </View>
            ) : viewMode === 'list' ? (
              <TaskTable
                groups={groupedBuckets}
                isGrouped={groupBy !== 'none'}
                isCompactLayout={layout.isMobile}
                isNarrowTablet={layout.isTabletPortrait}
                selectionMode={selectionMode}
                selectedIds={selectedIds}
                allowReorder={sortBy === 'custom'}
                onToggleSelect={handleToggleSelect}
                onToggleComplete={toggleTask}
                onPressTask={(t) => {
                  setSelectedTask(t);
                  setDetailsOpen(true);
                }}
                onUpdateTaskInline={updateTask}
                onEditTask={(t) => {
                  setEditingTask(t);
                  setDrawerOpen(true);
                }}
                onDuplicateTask={duplicateTask}
                onArchiveTask={archiveTask}
                onTogglePin={toggleTaskPin}
                onDeleteTask={confirmDelete}
                onMoveTask={handleMoveTask}
                onQuickAddInGroup={(groupKey) => {
                  setEditingTask(null);
                  setDrawerDefaults(
                    groupBy === 'project'
                      ? { project: groupKey === 'Personal Backlog' ? '' : groupKey }
                      : groupBy === 'category'
                        ? { category: groupKey }
                        : {}
                  );
                  setDrawerOpen(true);
                }}
              />
            ) : viewMode === 'kanban' ? (
              <KanbanBoard
                tasks={displayedTasks}
                isCompact={layout.isMobile}
                onMoveStatus={(task, nextStatus: TaskStatus) =>
                  updateTask({
                    ...task,
                    status: nextStatus,
                    completed: nextStatus === 'completed',
                  })
                }
                onPressTask={(t) => {
                  setSelectedTask(t);
                  setDetailsOpen(true);
                }}
                onAddInColumn={() => {
                  setEditingTask(null);
                  setDrawerOpen(true);
                }}
              />
            ) : (
              <View style={layout.isSplitLayout ? styles.calendarSplit : styles.calendarStack}>
                <View style={layout.isSplitLayout ? { flex: 1.1 } : undefined}>
                  <CalendarWidget
                    tasks={displayedTasks}
                    events={events}
                    selectedDate={calendarDate}
                    onSelectDate={setCalendarDate}
                    onOpenCalendar={() => {}}
                    isMobile={false}
                  />
                </View>
                <View style={layout.isSplitLayout ? { flex: 1.4 } : undefined}>
                  <View
                    style={[
                      styles.calDayCard,
                      { backgroundColor: semantic.surface, borderColor: semantic.border },
                    ]}
                  >
                    <View style={styles.calDayHeader}>
                      <Text style={[styles.calDayTitle, { color: semantic.textPrimary }]}>
                        Tasks on {calendarDate} ({calendarDayTasks.length})
                      </Text>
                      <Pressable
                        onPress={() => {
                          setEditingTask(null);
                          setDrawerDefaults({ dueDate: calendarDate });
                          setDrawerOpen(true);
                        }}
                        style={[styles.newTaskBtn, { backgroundColor: semantic.primary, paddingVertical: 6, paddingHorizontal: 10 }]}
                      >
                        <Plus size={14} color="#FFFFFF" />
                        <Text style={[styles.newTaskBtnText, { fontSize: 12 }]}>Add</Text>
                      </Pressable>
                    </View>
                    {calendarDayTasks.length === 0 ? (
                      <Text style={[styles.emptyCalText, { color: semantic.textMuted }]}>
                        No tasks scheduled on {calendarDate}.
                      </Text>
                    ) : (
                      <TaskTable
                        groups={[{ key: calendarDate, label: calendarDate, color: semantic.primary, tasks: calendarDayTasks }]}
                        isGrouped={false}
                        isCompactLayout
                        isNarrowTablet
                        selectionMode={false}
                        selectedIds={selectedIds}
                        onToggleSelect={handleToggleSelect}
                        onToggleComplete={toggleTask}
                        onPressTask={(t) => {
                          setSelectedTask(t);
                          setDetailsOpen(true);
                        }}
                        onUpdateTaskInline={updateTask}
                        onEditTask={(t) => {
                          setEditingTask(t);
                          setDrawerOpen(true);
                        }}
                        onDuplicateTask={duplicateTask}
                        onArchiveTask={archiveTask}
                        onTogglePin={toggleTaskPin}
                        onDeleteTask={confirmDelete}
                        onQuickAddInGroup={() => {}}
                      />
                    )}
                  </View>
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        <TaskDrawer
          visible={drawerOpen}
          initialTask={editingTask}
          defaultDueDate={drawerDefaults.dueDate}
          defaultProject={drawerDefaults.project}
          defaultCategory={drawerDefaults.category}
          onClose={() => {
            setDrawerOpen(false);
            setEditingTask(null);
          }}
          onSave={(data) => {
            if (editingTask) updateTask({ ...editingTask, ...data });
            else addTask(data);
          }}
          onDelete={(id) => {
            const target = tasks.find((t) => t.id === id);
            if (target) confirmDelete(target);
            setDrawerOpen(false);
          }}
        />

        <TaskDetailsModal
          visible={detailsOpen}
          task={selectedTask}
          onClose={() => {
            setDetailsOpen(false);
            setSelectedTask(null);
          }}
          onEdit={(t) => {
            setDetailsOpen(false);
            setEditingTask(t);
            setDrawerOpen(true);
          }}
          onDelete={() => {
            if (selectedTask) confirmDelete(selectedTask);
          }}
          onToggleComplete={(id) => {
            toggleTask(id);
            if (selectedTask?.id === id) {
              setSelectedTask({ ...selectedTask, completed: !selectedTask.completed });
            }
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
  scrollContent: { paddingTop: 18, paddingBottom: 36 },
  stage: { width: '100%', maxWidth: 1400, alignSelf: 'center', gap: 14 },
  newTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  newTaskBtnText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  overviewRow: { flexDirection: 'row', gap: 10 },
  overviewScroll: { flexDirection: 'row', gap: 10, paddingRight: 6 },
  overviewCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  overviewCardMobile: { width: 118, flex: undefined },
  overviewVal: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 20 },
  overviewLbl: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 11.5, marginTop: 2 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    flexWrap: 'wrap',
  },
  searchBox: {
    flex: 1,
    minWidth: 180,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 14 },
  viewSwitch: { flexDirection: 'row', borderRadius: 10, padding: 3, gap: 3 },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  viewBtnText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12.5 },
  subToolbar: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  pillFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  pillText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  bulkText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13, color: '#FFFFFF' },
  bulkBtns: { flexDirection: 'row', gap: 8 },
  bulkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bulkBtnText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12, color: '#FFFFFF' },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 12 },
  calendarSplit: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  calendarStack: { gap: 14 },
  calDayCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  calDayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calDayTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 15 },
  emptyCalText: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 13, paddingVertical: 16 },
});
