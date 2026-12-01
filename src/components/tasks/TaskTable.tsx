import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { TaskCategories } from '../../constants/categories';
import { Priority, TaskItem, TaskStatus } from '../../types';
import { TaskService } from '../../services/taskService';
import { formatDatePretty } from '../../utils';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../ui/Badges';

export interface TaskGroupBucket {
  key: string;
  label: string;
  color: string;
  tasks: TaskItem[];
}

interface TaskTableProps {
  groups: TaskGroupBucket[];
  isGrouped: boolean;
  isCompactLayout: boolean;
  isNarrowTablet: boolean;
  selectionMode: boolean;
  selectedIds: Set<string>;
  allowReorder?: boolean;
  onToggleSelect: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onPressTask: (task: TaskItem) => void;
  onUpdateTaskInline: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onDuplicateTask: (id: string) => void;
  onArchiveTask: (id: string, archived: boolean) => void;
  onTogglePin: (id: string) => void;
  onDeleteTask: (task: TaskItem) => void;
  onMoveTask?: (id: string, dir: -1 | 1) => void;
  onQuickAddInGroup: (groupKey: string) => void;
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high'];
const STATUSES: TaskStatus[] = ['pending', 'in_progress', 'completed'];

export const TaskTable: React.FC<TaskTableProps> = React.memo(
  ({
    groups,
    isGrouped,
    isCompactLayout,
    isNarrowTablet,
    selectionMode,
    selectedIds,
    allowReorder = false,
    onToggleSelect,
    onToggleComplete,
    onPressTask,
    onUpdateTaskInline,
    onEditTask,
    onDuplicateTask,
    onArchiveTask,
    onTogglePin,
    onDeleteTask,
    onMoveTask,
    onQuickAddInGroup,
  }) => {
    const { semantic } = useTheme();
    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
    const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

    const toggleGroup = (key: string) => {
      setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const cyclePriority = (task: TaskItem) => {
      const idx = PRIORITIES.indexOf(task.priority);
      const next = PRIORITIES[(idx + 1) % PRIORITIES.length];
      onUpdateTaskInline({ ...task, priority: next });
    };

    const cycleStatus = (task: TaskItem) => {
      const cur = TaskService.getEffectiveStatus(task);
      const idx = STATUSES.indexOf(cur);
      const next = STATUSES[(idx + 1) % STATUSES.length];
      onUpdateTaskInline({
        ...task,
        status: next,
        completed: next === 'completed',
      });
    };

    const cycleCategory = (task: TaskItem) => {
      const ids = TaskCategories.map((c) => c.id);
      const idx = ids.indexOf(task.category);
      const next = ids[(idx + 1) % ids.length];
      onUpdateTaskInline({ ...task, category: next });
    };

    const renderMobileCard = (task: TaskItem) => {
      const isSelected = selectedIds.has(task.id);
      const status = TaskService.getEffectiveStatus(task);
      const overdue = TaskService.isOverdue(task);
      const progress = TaskService.computeProgress(task.subtasks, task.progress, task.completed);
      const subDone = (task.subtasks || []).filter((s) => s.completed).length;
      const subTotal = (task.subtasks || []).length;

      return (
        <Pressable
          key={task.id}
          onPress={() => (selectionMode ? onToggleSelect(task.id) : onPressTask(task))}
          style={[
            styles.mobileCard,
            {
              backgroundColor: semantic.surface,
              borderColor: isSelected ? semantic.primary : semantic.border,
            },
          ]}
        >
          <View style={styles.mobileTop}>
            <Pressable
              onPress={() => (selectionMode ? onToggleSelect(task.id) : onToggleComplete(task.id))}
              style={[
                styles.checkbox,
                { borderColor: semantic.textMuted },
                (selectionMode ? isSelected : task.completed) && {
                  backgroundColor: selectionMode ? semantic.primary : semantic.success,
                  borderColor: selectionMode ? semantic.primary : semantic.success,
                },
              ]}
            >
              {(selectionMode ? isSelected : task.completed) && (
                <Check size={12} color="#FFFFFF" strokeWidth={3} />
              )}
            </Pressable>

            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.titleRow}>
                {task.pinned && <Pin size={12} color={semantic.warning} />}
                <Text
                  style={[
                    styles.taskTitle,
                    { color: semantic.textPrimary },
                    task.completed && { textDecorationLine: 'line-through', color: semantic.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {task.title}
                </Text>
              </View>
              {!!task.project && (
                <Text style={[styles.projectTag, { color: semantic.textSecondary }]} numberOfLines={1}>
                  {task.project}
                  {task.milestone ? ` / ${task.milestone}` : ''}
                </Text>
              )}
            </View>

            <Pressable onPress={() => onEditTask(task)} hitSlop={8}>
              <Edit3 size={15} color={semantic.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.mobileBadges}>
            <Pressable onPress={() => cycleCategory(task)}>
              <CategoryBadge category={task.category} compact />
            </Pressable>
            <Pressable onPress={() => cyclePriority(task)}>
              <PriorityBadge priority={task.priority} compact />
            </Pressable>
            <Pressable onPress={() => cycleStatus(task)}>
              <StatusBadge status={status} overdue={overdue} compact />
            </Pressable>
          </View>

          <View style={styles.mobileFoot}>
            <Text style={[styles.dateText, { color: overdue ? semantic.dangerText : semantic.textSecondary }]}>
              {formatDatePretty(task.dueDate)}
            </Text>
            {subTotal > 0 && (
              <Text style={[styles.subCountText, { color: semantic.textSecondary }]}>
                {subDone}/{subTotal} subtasks
              </Text>
            )}
            <Text style={[styles.pctText, { color: semantic.primary }]}>{progress}%</Text>
          </View>
        </Pressable>
      );
    };

    const renderTableHeader = () => (
      <View
        style={[
          styles.tableHeader,
          { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
        ]}
      >
        <View style={styles.colCheck} />
        <Text style={[styles.thText, styles.colName, { color: semantic.textSecondary }]}>TASK NAME</Text>
        <Text style={[styles.thText, styles.colCat, { color: semantic.textSecondary }]}>CATEGORY</Text>
        {!isNarrowTablet && (
          <Text style={[styles.thText, styles.colSub, { color: semantic.textSecondary }]}>SUBTASKS</Text>
        )}
        <Text style={[styles.thText, styles.colPrio, { color: semantic.textSecondary }]}>PRIORITY</Text>
        <Text style={[styles.thText, styles.colStatus, { color: semantic.textSecondary }]}>STATUS</Text>
        <Text style={[styles.thText, styles.colDate, { color: semantic.textSecondary }]}>DUE DATE</Text>
        {!isNarrowTablet && (
          <Text style={[styles.thText, styles.colProg, { color: semantic.textSecondary }]}>PROGRESS</Text>
        )}
        <Text style={[styles.thText, styles.colAct, { color: semantic.textSecondary, textAlign: 'right' }]}>
          ACTIONS
        </Text>
      </View>
    );

    const renderTableRow = (task: TaskItem, idx: number, total: number) => {
      const isSelected = selectedIds.has(task.id);
      const isExpanded = Boolean(expandedTaskIds[task.id]);
      const status = TaskService.getEffectiveStatus(task);
      const overdue = TaskService.isOverdue(task);
      const progress = TaskService.computeProgress(task.subtasks, task.progress, task.completed);
      const subDone = (task.subtasks || []).filter((s) => s.completed).length;
      const subTotal = (task.subtasks || []).length;

      return (
        <View
          key={task.id}
          style={[
            styles.rowWrap,
            {
              backgroundColor: idx % 2 === 1 ? semantic.tableRowAlt : semantic.surface,
              borderBottomColor: semantic.divider,
            },
          ]}
        >
          <View style={styles.tableRow}>
            <View style={styles.colCheck}>
              <Pressable
                onPress={() => (selectionMode ? onToggleSelect(task.id) : onToggleComplete(task.id))}
                hitSlop={6}
                style={[
                  styles.checkbox,
                  { borderColor: semantic.textMuted },
                  (selectionMode ? isSelected : task.completed) && {
                    backgroundColor: selectionMode ? semantic.primary : semantic.success,
                    borderColor: selectionMode ? semantic.primary : semantic.success,
                  },
                ]}
              >
                {(selectionMode ? isSelected : task.completed) && (
                  <Check size={12} color="#FFFFFF" strokeWidth={3} />
                )}
              </Pressable>
            </View>

            <Pressable
              onPress={() => onPressTask(task)}
              style={[styles.colName, styles.nameCell]}
            >
              <View style={styles.titleRow}>
                {task.pinned && <Pin size={12} color={semantic.warning} />}
                <Text
                  style={[
                    styles.taskTitle,
                    { color: semantic.textPrimary },
                    task.completed && { textDecorationLine: 'line-through', color: semantic.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {task.title}
                </Text>
                {task.reminderEnabled && <Bell size={12} color={semantic.alarmAccent} />}
              </View>
              {(task.project || task.description) && (
                <View style={styles.subMetaLine}>
                  {!!task.project && (
                    <Text style={[styles.projectTag, { color: semantic.primary }]} numberOfLines={1}>
                      {task.project}
                      {task.milestone ? ` › ${task.milestone}` : ''}
                    </Text>
                  )}
                  {!!task.description && (
                    <Pressable
                      onPress={() =>
                        setExpandedTaskIds((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                      }
                      hitSlop={4}
                    >
                      <Text style={[styles.expandHint, { color: semantic.textMuted }]}>
                        {isExpanded ? 'Hide info' : 'Details'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </Pressable>

            <View style={styles.colCat}>
              <Pressable onPress={() => cycleCategory(task)}>
                <CategoryBadge category={task.category} compact />
              </Pressable>
            </View>

            {!isNarrowTablet && (
              <View style={styles.colSub}>
                <Text style={[styles.cellText, { color: semantic.textSecondary }]}>
                  {subTotal > 0 ? `${subDone}/${subTotal}` : '—'}
                </Text>
              </View>
            )}

            <View style={styles.colPrio}>
              <Pressable onPress={() => cyclePriority(task)}>
                <PriorityBadge priority={task.priority} compact />
              </Pressable>
            </View>

            <View style={styles.colStatus}>
              <Pressable onPress={() => cycleStatus(task)}>
                <StatusBadge status={status} overdue={overdue} compact />
              </Pressable>
            </View>

            <View style={styles.colDate}>
              <Text
                style={[
                  styles.cellText,
                  { color: overdue ? semantic.dangerText : semantic.textSecondary },
                ]}
                numberOfLines={1}
              >
                {formatDatePretty(task.dueDate)}
              </Text>
            </View>

            {!isNarrowTablet && (
              <View style={styles.colProg}>
                <View style={styles.progRow}>
                  <View style={[styles.progTrack, { backgroundColor: semantic.surfaceMuted }]}>
                    <View
                      style={[
                        styles.progFill,
                        {
                          width: `${progress}%`,
                          backgroundColor: progress >= 100 ? semantic.success : semantic.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progText, { color: semantic.textSecondary }]}>{progress}%</Text>
                </View>
              </View>
            )}

            <View style={styles.colAct}>
              {allowReorder && onMoveTask && (
                <>
                  <Pressable
                    onPress={() => onMoveTask(task.id, -1)}
                    disabled={idx === 0}
                    style={{ opacity: idx === 0 ? 0.3 : 1, padding: 3 }}
                  >
                    <ArrowUp size={13} color={semantic.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => onMoveTask(task.id, 1)}
                    disabled={idx === total - 1}
                    style={{ opacity: idx === total - 1 ? 0.3 : 1, padding: 3 }}
                  >
                    <ArrowDown size={13} color={semantic.textSecondary} />
                  </Pressable>
                </>
              )}
              <Pressable onPress={() => onTogglePin(task.id)} hitSlop={6} style={styles.actIcon}>
                <Pin size={14} color={task.pinned ? semantic.warning : semantic.textMuted} />
              </Pressable>
              <Pressable onPress={() => onDuplicateTask(task.id)} hitSlop={6} style={styles.actIcon}>
                <Copy size={14} color={semantic.textMuted} />
              </Pressable>
              <Pressable
                onPress={() => onArchiveTask(task.id, !task.archived)}
                hitSlop={6}
                style={styles.actIcon}
              >
                <Archive size={14} color={semantic.textMuted} />
              </Pressable>
              <Pressable onPress={() => onEditTask(task)} hitSlop={6} style={styles.actIcon}>
                <Edit3 size={14} color={semantic.primary} />
              </Pressable>
              <Pressable onPress={() => onDeleteTask(task)} hitSlop={6} style={styles.actIcon}>
                <Trash2 size={14} color={semantic.danger} />
              </Pressable>
            </View>
          </View>

          {isExpanded && !!task.description && (
            <View style={[styles.expandedBox, { backgroundColor: semantic.surfaceSecondary }]}>
              <Text style={[styles.expandedDesc, { color: semantic.textSecondary }]}>
                {task.description}
              </Text>
              {task.tags && task.tags.length > 0 && (
                <View style={styles.tagsRow}>
                  {task.tags.map((tg) => (
                    <View key={tg} style={[styles.tagChip, { backgroundColor: semantic.taskPastel }]}>
                      <Text style={[styles.tagText, { color: semantic.primary }]}>#{tg}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      );
    };

    return (
      <View style={styles.container}>
        {groups.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.key]);
          const completedInGroup = group.tasks.filter((t) => t.completed).length;
          const pct =
            group.tasks.length > 0
              ? Math.round((completedInGroup / group.tasks.length) * 100)
              : 0;

          return (
            <View
              key={group.key}
              style={[
                styles.groupCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
              ]}
            >
              {isGrouped && (
                <View style={[styles.groupHeader, { borderBottomColor: semantic.divider }]}>
                  <Pressable
                    onPress={() => toggleGroup(group.key)}
                    style={styles.groupHeaderLeft}
                  >
                    {isCollapsed ? (
                      <ChevronRight size={16} color={semantic.textSecondary} />
                    ) : (
                      <ChevronDown size={16} color={semantic.textSecondary} />
                    )}
                    <View style={[styles.groupDot, { backgroundColor: group.color }]} />
                    <Text style={[styles.groupTitle, { color: semantic.textPrimary }]}>
                      {group.label}
                    </Text>
                    <View style={[styles.groupCountBadge, { backgroundColor: semantic.surfaceSecondary }]}>
                      <Text style={[styles.groupCountText, { color: semantic.textSecondary }]}>
                        {completedInGroup}/{group.tasks.length} · {pct}%
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => onQuickAddInGroup(group.key)}
                    style={[styles.groupAddBtn, { backgroundColor: semantic.taskPastel }]}
                  >
                    <Plus size={13} color={semantic.primary} />
                    <Text style={[styles.groupAddText, { color: semantic.primary }]}>Add Task</Text>
                  </Pressable>
                </View>
              )}

              {!isCollapsed &&
                (isCompactLayout ? (
                  <View style={styles.mobileList}>
                    {group.tasks.map((t) => renderMobileCard(t))}
                  </View>
                ) : (
                  <View>
                    {renderTableHeader()}
                    {group.tasks.map((t, i) => renderTableRow(t, i, group.tasks.length))}
                  </View>
                ))}
            </View>
          );
        })}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: { gap: 14 },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
  },
  groupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  groupDot: { width: 9, height: 9, borderRadius: 5 },
  groupTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14 },
  groupCountBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  groupCountText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11 },
  groupAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  groupAddText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },

  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  thText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  rowWrap: {
    borderBottomWidth: 1,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  colCheck: { width: 28, alignItems: 'center' },
  colName: { flex: 2.2, minWidth: 140 },
  colCat: { flex: 1, minWidth: 88 },
  colSub: { width: 68, alignItems: 'center' },
  colPrio: { flex: 0.95, minWidth: 80 },
  colStatus: { flex: 1.1, minWidth: 96 },
  colDate: { width: 82 },
  colProg: { width: 96 },
  colAct: {
    width: 126,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  nameCell: { gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  taskTitle: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13.5, flexShrink: 1 },
  subMetaLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  projectTag: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 11 },
  expandHint: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11, textDecorationLine: 'underline' },
  cellText: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12 },
  progRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 3 },
  progText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11, width: 32 },
  actIcon: { padding: 3 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedBox: {
    paddingHorizontal: 50,
    paddingVertical: 10,
    gap: 6,
  },
  expandedDesc: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12.5, lineHeight: 18 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  tagText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11 },

  mobileList: { padding: 10, gap: 10 },
  mobileCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  mobileTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mobileBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  mobileFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dateText: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12 },
  subCountText: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11.5 },
  pctText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12 },
});
