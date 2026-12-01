import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Pin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { TaskCategories, ReminderOptions, RepeatOptions } from '../../constants/categories';
import { EventRepeat, Priority, SubtaskItem, TaskCategory, TaskItem, TaskStatus } from '../../types';
import { TaskService } from '../../services/taskService';
import { generateUniqueId, getTodayDateString, formatDatePretty, formatTimePretty } from '../../utils';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { DateTimePickerModal } from '../common/DateTimePickerModal';

interface TaskDrawerProps {
  visible: boolean;
  initialTask?: TaskItem | null;
  defaultDueDate?: string;
  defaultProject?: string;
  defaultCategory?: string;
  onClose: () => void;
  onSave: (data: Parameters<typeof TaskService.createTask>[0]) => void;
  onDelete?: (id: string) => void;
}

const TEMPLATES = [
  {
    name: 'Deep Work',
    category: 'Work',
    priority: 'high' as Priority,
    subtasks: ['Outline key goal', '90-min focus block', 'Review output'],
  },
  {
    name: 'Project Milestone',
    category: 'Project',
    priority: 'high' as Priority,
    subtasks: ['Define scope', 'Implement & test', 'Sign-off'],
  },
  {
    name: 'Health Check-in',
    category: 'Health',
    priority: 'medium' as Priority,
    subtasks: ['Workout / Walk', 'Hydration & rest'],
  },
];

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  visible,
  initialTask,
  defaultDueDate,
  defaultProject,
  defaultCategory,
  onClose,
  onSave,
  onDelete,
}) => {
  const { semantic } = useTheme();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState('');
  const [milestone, setMilestone] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [tagsInput, setTagsInput] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState(getTodayDateString());
  const [dueTime, setDueTime] = useState('12:00');
  const [repeat, setRepeat] = useState<EventRepeat>('none');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [manualProgress, setManualProgress] = useState(0);
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [pinned, setPinned] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('30_min_before');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description || '');
      setProject(initialTask.project || '');
      setMilestone(initialTask.milestone || '');
      setCategory(initialTask.category || 'Work');
      setTagsInput((initialTask.tags || []).join(', '));
      setStartDate(initialTask.startDate || '');
      setDueDate(initialTask.dueDate || getTodayDateString());
      setDueTime(initialTask.dueTime || '12:00');
      setRepeat(initialTask.repeat || 'none');
      setPriority(initialTask.priority || 'medium');
      setStatus(TaskService.getEffectiveStatus(initialTask));
      setSubtasks(initialTask.subtasks || []);
      setManualProgress(initialTask.progress ?? 0);
      setUrl(initialTask.url || '');
      setNotes(initialTask.notes || '');
      setPinned(Boolean(initialTask.pinned));
      setReminderEnabled(Boolean(initialTask.reminderEnabled));
      setReminderTime(initialTask.reminderTime || '30_min_before');
      setShowAdvanced(Boolean(initialTask.url || initialTask.notes || initialTask.reminderEnabled));
    } else {
      setTitle('');
      setDescription('');
      setProject(defaultProject || '');
      setMilestone('');
      setCategory(defaultCategory || 'Work');
      setTagsInput('');
      setStartDate('');
      setDueDate(defaultDueDate || getTodayDateString());
      setDueTime('12:00');
      setRepeat('none');
      setPriority('medium');
      setStatus('pending');
      setSubtasks([]);
      setManualProgress(0);
      setUrl('');
      setNotes('');
      setPinned(false);
      setReminderEnabled(false);
      setReminderTime('30_min_before');
      setShowAdvanced(false);
    }
    setNewSubtask('');
    setError('');
  }, [defaultCategory, defaultDueDate, defaultProject, initialTask, visible]);

  const computedProgress = TaskService.computeProgress(
    subtasks,
    manualProgress,
    status === 'completed'
  );

  const handleAddSubtask = () => {
    const t = newSubtask.trim();
    if (!t) return;
    setSubtasks((prev) => [...prev, { id: generateUniqueId('sub'), title: t, completed: false }]);
    setNewSubtask('');
  };

  const handleApplyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    if (!title.trim()) setTitle(tpl.name);
    setCategory(tpl.category);
    setPriority(tpl.priority);
    setSubtasks(
      tpl.subtasks.map((s) => ({ id: generateUniqueId('sub'), title: s, completed: false }))
    );
  };

  const handleSave = () => {
    if (!title.trim()) {
      setError('Please enter a task title');
      return;
    }
    const tags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      priority,
      status,
      project: project.trim() || undefined,
      milestone: milestone.trim() || undefined,
      subtasks: subtasks.length > 0 ? subtasks : undefined,
      tags: tags.length > 0 ? tags : undefined,
      progress: computedProgress,
      startDate: startDate.trim() || undefined,
      dueDate,
      dueTime: dueTime.trim() || undefined,
      repeat,
      pinned,
      notes: notes.trim() || undefined,
      url: url.trim() || undefined,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : 'none',
    });
    onClose();
  };

  const inputStyle = [
    styles.input,
    {
      color: semantic.textPrimary,
      backgroundColor: semantic.surfaceSecondary,
      borderColor: semantic.border,
    },
  ];

  const footer = (
    <>
      {initialTask && onDelete && (
        <Pressable
          onPress={() => onDelete(initialTask.id)}
          style={[styles.deleteBtn, { backgroundColor: semantic.dangerBg }]}
        >
          <Trash2 size={15} color={semantic.dangerText} />
          <Text style={[styles.deleteText, { color: semantic.dangerText }]}>Delete</Text>
        </Pressable>
      )}
      <View style={{ flex: 1 }} />
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Cancel"
        style={[styles.cancelBtn, { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border }]}
      >
        <Text style={[styles.cancelText, { color: semantic.textPrimary }]}>Cancel</Text>
      </Pressable>
      <Pressable
        onPress={handleSave}
        accessibilityRole="button"
        accessibilityLabel={initialTask ? 'Save Changes' : 'Save Task'}
        style={[styles.saveBtn, { backgroundColor: semantic.primary }]}
      >
        <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
        <Text style={styles.saveText}>{initialTask ? 'Save Changes' : 'Save Task'}</Text>
      </Pressable>
    </>
  );

  return (
    <>
      <ResponsiveModal
        visible={visible}
        onClose={onClose}
        title={initialTask ? 'Edit Task' : 'Create New Task'}
        subtitle="Organize schedule, subtasks, and offline reminders"
        footer={footer}
      >
        {/* Quick Templates */}
        {!initialTask && (
          <View style={styles.templateBar}>
            <View style={styles.templateLabelRow}>
              <Sparkles size={13} color={semantic.primary} />
              <Text style={[styles.sectionTiny, { color: semantic.textSecondary }]}>
                Quick Templates
              </Text>
            </View>
            <View style={styles.chipWrap}>
              {TEMPLATES.map((tpl) => (
                <Pressable
                  key={tpl.name}
                  onPress={() => handleApplyTemplate(tpl)}
                  style={[
                    styles.templateChip,
                    { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}30` },
                  ]}
                >
                  <Text style={[styles.templateChipText, { color: semantic.primary }]}>
                    + {tpl.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Section 1: Basic Information */}
        <View style={[styles.sectionBox, { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border }]}>
          <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>Basic Information</Text>

          <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Task Title *</Text>
          <TextInput
            value={title}
            onChangeText={(t) => {
              setTitle(t);
              if (error) setError('');
            }}
            placeholder="e.g. Finalize Q4 product roadmap"
            placeholderTextColor={semantic.textMuted}
            style={[inputStyle, { backgroundColor: semantic.surface }]}
          />
          {!!error && <Text style={[styles.errorText, { color: semantic.danger }]}>{error}</Text>}

          <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Add context or acceptance criteria..."
            placeholderTextColor={semantic.textMuted}
            multiline
            numberOfLines={2}
            style={[inputStyle, styles.textArea, { backgroundColor: semantic.surface }]}
          />

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Project</Text>
              <TextInput
                value={project}
                onChangeText={setProject}
                placeholder="e.g. Website Redesign"
                placeholderTextColor={semantic.textMuted}
                style={[inputStyle, { backgroundColor: semantic.surface }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Milestone</Text>
              <TextInput
                value={milestone}
                onChangeText={setMilestone}
                placeholder="e.g. Frontend v1"
                placeholderTextColor={semantic.textMuted}
                style={[inputStyle, { backgroundColor: semantic.surface }]}
              />
            </View>
          </View>

          <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Category</Text>
          <View style={styles.chipWrap}>
            {TaskCategories.map((c) => {
              const active = category === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCategory(c.id)}
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: active ? `${c.color}20` : semantic.surface,
                      borderColor: active ? c.color : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      { color: active ? c.color : semantic.textSecondary },
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Tags (comma-separated)</Text>
          <TextInput
            value={tagsInput}
            onChangeText={setTagsInput}
            placeholder="e.g. design, urgent, review"
            placeholderTextColor={semantic.textMuted}
            style={[inputStyle, { backgroundColor: semantic.surface }]}
          />
        </View>

        {/* Section 2: Schedule */}
        <View style={[styles.sectionBox, { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border }]}>
          <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>Schedule</Text>

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Due Date & Time</Text>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={[
                  styles.pickerBtn,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                <Calendar size={15} color={semantic.primary} />
                <Text style={[styles.pickerText, { color: semantic.textPrimary }]} numberOfLines={1}>
                  {formatDatePretty(dueDate)} · {formatTimePretty(dueTime)}
                </Text>
              </Pressable>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Start Date (Optional)</Text>
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={semantic.textMuted}
                style={[inputStyle, { backgroundColor: semantic.surface }]}
              />
            </View>
          </View>

          <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Recurring</Text>
          <View style={styles.chipWrap}>
            {RepeatOptions.map((opt) => {
              const active = repeat === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setRepeat(opt.value as EventRepeat)}
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: active ? semantic.taskPastel : semantic.surface,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      { color: active ? semantic.primary : semantic.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Section 3: Organization & Subtasks */}
        <View style={[styles.sectionBox, { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border }]}>
          <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>Organization</Text>

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Priority</Text>
              <View style={styles.chipWrap}>
                {(['low', 'medium', 'high'] as Priority[]).map((p) => {
                  const active = priority === p;
                  const pColor =
                    p === 'high' ? semantic.danger : p === 'medium' ? semantic.warning : semantic.success;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => setPriority(p)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? `${pColor}22` : semantic.surface,
                          borderColor: active ? pColor : semantic.border,
                        },
                      ]}
                    >
                      <Text style={[styles.choiceText, { color: active ? pColor : semantic.textSecondary }]}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Status</Text>
              <View style={styles.chipWrap}>
                {(
                  [
                    { id: 'pending', label: 'Pending' },
                    { id: 'in_progress', label: 'In Progress' },
                    { id: 'completed', label: 'Done' },
                  ] as const
                ).map((s) => {
                  const active = status === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setStatus(s.id)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? semantic.taskPastel : semantic.surface,
                          borderColor: active ? semantic.primary : semantic.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          { color: active ? semantic.primary : semantic.textSecondary },
                        ]}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Subtasks */}
          <View style={styles.subtaskHeader}>
            <Text style={[styles.fieldLabel, { color: semantic.textSecondary, marginTop: 6 }]}>
              Subtasks ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
            </Text>
            <Text style={[styles.progressLabel, { color: semantic.primary }]}>
              {computedProgress}% Progress
            </Text>
          </View>

          <View style={styles.subtaskInputRow}>
            <TextInput
              value={newSubtask}
              onChangeText={setNewSubtask}
              placeholder="Add a subtask step..."
              placeholderTextColor={semantic.textMuted}
              onSubmitEditing={handleAddSubtask}
              style={[inputStyle, { flex: 1, backgroundColor: semantic.surface }]}
            />
            <Pressable
              onPress={handleAddSubtask}
              style={[styles.addSubBtn, { backgroundColor: semantic.primary }]}
            >
              <Plus size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          {subtasks.map((sub) => (
            <View
              key={sub.id}
              style={[styles.subtaskRow, { backgroundColor: semantic.surface, borderColor: semantic.border }]}
            >
              <Pressable
                onPress={() =>
                  setSubtasks((prev) =>
                    prev.map((item) =>
                      item.id === sub.id ? { ...item, completed: !item.completed } : item
                    )
                  )
                }
                style={[
                  styles.subCheck,
                  { borderColor: semantic.textMuted },
                  sub.completed && { backgroundColor: semantic.success, borderColor: semantic.success },
                ]}
              >
                {sub.completed && <Check size={11} color="#FFFFFF" strokeWidth={3} />}
              </Pressable>
              <Text
                style={[
                  styles.subTitle,
                  { color: semantic.textPrimary },
                  sub.completed && { textDecorationLine: 'line-through', color: semantic.textMuted },
                ]}
              >
                {sub.title}
              </Text>
              <Pressable
                onPress={() => setSubtasks((prev) => prev.filter((item) => item.id !== sub.id))}
                hitSlop={8}
              >
                <Trash2 size={14} color={semantic.textMuted} />
              </Pressable>
            </View>
          ))}

          {subtasks.length === 0 && (
            <View style={styles.manualProgressRow}>
              <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>
                Manual Progress
              </Text>
              <View style={styles.chipWrap}>
                {[0, 25, 50, 75, 100].map((val) => {
                  const active = manualProgress === val;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => setManualProgress(val)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? semantic.taskPastel : semantic.surface,
                          borderColor: active ? semantic.primary : semantic.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          { color: active ? semantic.primary : semantic.textSecondary },
                        ]}
                      >
                        {val}%
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* Collapsible Additional Information */}
        <Pressable
          onPress={() => setShowAdvanced((v) => !v)}
          style={[styles.advancedToggle, { borderColor: semantic.border, backgroundColor: semantic.surfaceSecondary }]}
        >
          <View style={styles.advancedLeft}>
            <FolderKanban size={15} color={semantic.primary} />
            <Text style={[styles.advancedTitle, { color: semantic.textPrimary }]}>
              Additional Information & Reminder
            </Text>
          </View>
          {showAdvanced ? (
            <ChevronUp size={16} color={semantic.textSecondary} />
          ) : (
            <ChevronDown size={16} color={semantic.textSecondary} />
          )}
        </Pressable>

        {showAdvanced && (
          <View style={[styles.sectionBox, { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border }]}>
            <View style={styles.switchRow}>
              <View style={styles.switchLeft}>
                <Pin size={15} color={semantic.warning} />
                <Text style={[styles.switchLabel, { color: semantic.textPrimary }]}>Pin Important Task</Text>
              </View>
              <Switch value={pinned} onValueChange={setPinned} />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchLeft}>
                <Bell size={15} color={semantic.alarmAccent} />
                <Text style={[styles.switchLabel, { color: semantic.textPrimary }]}>Local Alarm Reminder</Text>
              </View>
              <Switch value={reminderEnabled} onValueChange={setReminderEnabled} />
            </View>

            {reminderEnabled && (
              <View style={styles.chipWrap}>
                {ReminderOptions.filter((r) => r.value !== 'none').map((opt) => {
                  const active = reminderTime === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setReminderTime(opt.value)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? semantic.alarmPastel : semantic.surface,
                          borderColor: active ? semantic.alarmAccent : semantic.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          { color: active ? semantic.alarmAccent : semantic.textSecondary },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Reference URL</Text>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="https://..."
              placeholderTextColor={semantic.textMuted}
              autoCapitalize="none"
              style={[inputStyle, { backgroundColor: semantic.surface }]}
            />

            <Text style={[styles.fieldLabel, { color: semantic.textSecondary }]}>Additional Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Notes, links, or checklist details..."
              placeholderTextColor={semantic.textMuted}
              multiline
              numberOfLines={2}
              style={[inputStyle, styles.textArea, { backgroundColor: semantic.surface }]}
            />
          </View>
        )}
      </ResponsiveModal>

      <DateTimePickerModal
        visible={showDatePicker}
        initialDate={dueDate}
        initialTime={dueTime}
        onClose={() => setShowDatePicker(false)}
        onSelect={(d: string, t?: string) => {
          setDueDate(d);
          if (t) setDueTime(t);
          setShowDatePicker(false);
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  templateBar: { gap: 6 },
  templateLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sectionTiny: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5 },
  templateChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  templateChipText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  sectionBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  sectionTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14,
    marginBottom: 2,
  },
  fieldLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
    marginTop: 4,
  },
  input: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 14.5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  textArea: {
    minHeight: 62,
    textAlignVertical: 'top',
  },
  errorText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  choiceText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  pickerText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13,
    flex: 1,
  },
  subtaskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressLabel: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12,
  },
  subtaskInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addSubBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  subCheck: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTitle: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13,
  },
  manualProgressRow: {
    gap: 6,
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  advancedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  advancedTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13.5,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  deleteText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13 },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  cancelText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13.5 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5, color: '#FFFFFF' },
});
