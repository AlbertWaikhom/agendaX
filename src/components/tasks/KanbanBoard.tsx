import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ArrowRight, Calendar, Plus } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { TaskItem, TaskStatus } from '../../types';
import { TaskService } from '../../services/taskService';
import { formatDatePretty } from '../../utils';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../ui/Badges';

interface KanbanBoardProps {
  tasks: TaskItem[];
  isCompact: boolean;
  onMoveStatus: (task: TaskItem, nextStatus: TaskStatus) => void;
  onPressTask: (task: TaskItem) => void;
  onAddInColumn: (status: TaskStatus) => void;
}

const COLUMNS: Array<{ status: TaskStatus; title: string; accent: string }> = [
  { status: 'pending', title: 'To Do', accent: '#68758B' },
  { status: 'in_progress', title: 'In Progress', accent: '#4379DE' },
  { status: 'completed', title: 'Completed', accent: '#27BF91' },
];

export const KanbanBoard: React.FC<KanbanBoardProps> = React.memo(
  ({ tasks, isCompact, onMoveStatus, onPressTask, onAddInColumn }) => {
    const { semantic, isDark } = useTheme();
    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
    const [hoverColumn, setHoverColumn] = useState<TaskStatus | null>(null);

    const renderColumn = (col: (typeof COLUMNS)[number], colIdx: number) => {
      const colTasks = tasks.filter((t) => TaskService.getEffectiveStatus(t) === col.status);
      const isDropTarget = hoverColumn === col.status;

      return (
        <View
          key={col.status}
          // @ts-ignore web drag-and-drop handlers
          onDragOver={(e: any) => {
            if (Platform.OS !== 'web') return;
            e.preventDefault();
            if (hoverColumn !== col.status) setHoverColumn(col.status);
          }}
          // @ts-ignore
          onDragLeave={() => {
            if (Platform.OS === 'web') setHoverColumn(null);
          }}
          // @ts-ignore
          onDrop={(e: any) => {
            if (Platform.OS !== 'web') return;
            e.preventDefault();
            setHoverColumn(null);
            const id = e.dataTransfer?.getData('text/plain') || draggedTaskId;
            const found = tasks.find((t) => t.id === id);
            if (found) onMoveStatus(found, col.status);
            setDraggedTaskId(null);
          }}
          style={[
            styles.column,
            isCompact && styles.columnMobile,
            {
              backgroundColor: semantic.surfaceSecondary,
              borderColor: isDropTarget ? semantic.primary : semantic.border,
            },
          ]}
        >
          <View style={styles.colHeader}>
            <View style={styles.colTitleRow}>
              <View style={[styles.colDot, { backgroundColor: col.accent }]} />
              <Text style={[styles.colTitle, { color: semantic.textPrimary }]}>{col.title}</Text>
              <View style={[styles.colCount, { backgroundColor: semantic.surface }]}>
                <Text style={[styles.colCountText, { color: semantic.textSecondary }]}>
                  {colTasks.length}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => onAddInColumn(col.status)}
              style={[styles.addBtn, { backgroundColor: semantic.surface }]}
            >
              <Plus size={14} color={semantic.primary} />
            </Pressable>
          </View>

          <View style={styles.cardsStack}>
            {colTasks.length === 0 ? (
              <Text style={[styles.emptyColText, { color: semantic.textMuted }]}>
                No tasks in {col.title}
              </Text>
            ) : (
              colTasks.map((task) => {
                const overdue = TaskService.isOverdue(task);
                const progress = TaskService.computeProgress(
                  task.subtasks,
                  task.progress,
                  task.completed
                );

                return (
                  <Pressable
                    key={task.id}
                    onPress={() => onPressTask(task)}
                    // @ts-ignore web draggable
                    draggable={Platform.OS === 'web'}
                    // @ts-ignore
                    onDragStart={(e: any) => {
                      if (Platform.OS !== 'web') return;
                      setDraggedTaskId(task.id);
                      e.dataTransfer?.setData('text/plain', task.id);
                    }}
                    style={[
                      styles.card,
                      {
                        backgroundColor: semantic.surface,
                        borderColor: semantic.border,
                        ...(isDark ? {} : ThemeShadows.sm),
                      },
                    ]}
                  >
                    <View style={styles.cardBadges}>
                      <CategoryBadge category={task.category} compact />
                      <PriorityBadge priority={task.priority} compact />
                      {overdue && <StatusBadge status={col.status} overdue compact />}
                    </View>

                    <Text
                      style={[
                        styles.cardTitle,
                        { color: semantic.textPrimary },
                        task.completed && {
                          textDecorationLine: 'line-through',
                          color: semantic.textMuted,
                        },
                      ]}
                      numberOfLines={2}
                    >
                      {task.title}
                    </Text>

                    {!!task.project && (
                      <Text style={[styles.cardProject, { color: semantic.primary }]} numberOfLines={1}>
                        {task.project}
                      </Text>
                    )}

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

                    <View style={styles.cardFoot}>
                      <View style={styles.dateRow}>
                        <Calendar size={12} color={overdue ? semantic.danger : semantic.textMuted} />
                        <Text
                          style={[
                            styles.dateText,
                            { color: overdue ? semantic.dangerText : semantic.textSecondary },
                          ]}
                        >
                          {formatDatePretty(task.dueDate)}
                        </Text>
                      </View>

                      <View style={styles.moveBtns}>
                        {colIdx > 0 && (
                          <Pressable
                            onPress={() => onMoveStatus(task, COLUMNS[colIdx - 1].status)}
                            hitSlop={6}
                            style={[styles.movePill, { backgroundColor: semantic.surfaceSecondary }]}
                            accessibilityLabel={`Move to ${COLUMNS[colIdx - 1].title}`}
                          >
                            <ArrowLeft size={12} color={semantic.textSecondary} />
                          </Pressable>
                        )}
                        {colIdx < COLUMNS.length - 1 && (
                          <Pressable
                            onPress={() => onMoveStatus(task, COLUMNS[colIdx + 1].status)}
                            hitSlop={6}
                            style={[styles.movePill, { backgroundColor: semantic.taskPastel }]}
                            accessibilityLabel={`Move to ${COLUMNS[colIdx + 1].title}`}
                          >
                            <ArrowRight size={12} color={semantic.primary} />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>
        </View>
      );
    };

    if (isCompact) {
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollRow}>
          {COLUMNS.map((c, i) => renderColumn(c, i))}
        </ScrollView>
      );
    }

    return <View style={styles.boardRow}>{COLUMNS.map((c, i) => renderColumn(c, i))}</View>;
  }
);

const styles = StyleSheet.create({
  boardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    width: '100%',
  },
  scrollRow: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 8,
  },
  column: {
    flex: 1,
    minWidth: 0,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  columnMobile: {
    width: 280,
    flex: undefined,
  },
  colHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  colTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colDot: { width: 8, height: 8, borderRadius: 4 },
  colTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14 },
  colCount: { paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 99 },
  colCountText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11 },
  addBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardsStack: { gap: 10 },
  emptyColText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    textAlign: 'center',
    paddingVertical: 18,
  },
  card: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  cardBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  cardTitle: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13.5, lineHeight: 19 },
  cardProject: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 11.5 },
  progTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 3 },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dateText: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 11.5 },
  moveBtns: { flexDirection: 'row', gap: 6 },
  movePill: {
    width: 26,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
