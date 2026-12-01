import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  CornerDownRight,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { NoteChecklistItem } from '../../types/note';
import { Priority } from '../../types';
import { ThemeTypography } from '../../theme';
import { generateUniqueId, getTodayDateString } from '../../utils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface ChecklistEditorProps {
  items: NoteChecklistItem[];
  onChange: (next: NoteChecklistItem[]) => void;
  onConvertToTask?: (item: NoteChecklistItem, priority: Priority, dueDate: string) => Promise<string | undefined>;
}

export const ChecklistEditor: React.FC<ChecklistEditorProps> = ({
  items,
  onChange,
  onConvertToTask,
}) => {
  const { semantic } = useTheme();
  const [newItemText, setNewItemText] = useState('');
  const [taskModalItem, setTaskModalItem] = useState<NoteChecklistItem | null>(null);
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');
  const [taskDeadline, setTaskDeadline] = useState(getTodayDateString());

  const completedCount = items.filter((i) => i.completed).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const addItem = () => {
    const t = newItemText.trim();
    if (!t) return;
    onChange([
      ...items,
      { id: generateUniqueId('chk'), text: t, completed: false, indentLevel: 0 },
    ]);
    setNewItemText('');
  };

  const toggleItem = (id: string) => {
    onChange(items.map((it) => (it.id === id ? { ...it, completed: !it.completed } : it)));
  };

  const updateText = (id: string, text: string) => {
    onChange(items.map((it) => (it.id === id ? { ...it, text } : it)));
  };

  const toggleIndent = (id: string) => {
    onChange(
      items.map((it) =>
        it.id === id ? { ...it, indentLevel: it.indentLevel === 1 ? 0 : 1 } : it
      )
    );
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [picked] = copy.splice(idx, 1);
    copy.splice(target, 0, picked);
    onChange(copy);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((it) => it.id !== id));
  };

  const handleConfirmConvert = async () => {
    if (!taskModalItem || !onConvertToTask) return;
    const taskId = await onConvertToTask(taskModalItem, taskPriority, taskDeadline);
    if (taskId) {
      onChange(
        items.map((it) =>
          it.id === taskModalItem.id ? { ...it, linkedTaskId: taskId } : it
        )
      );
    }
    setTaskModalItem(null);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: semantic.surface, borderColor: semantic.border },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <CheckSquare size={15} color={semantic.expenseAccent} />
          <Text style={[styles.title, { color: semantic.textPrimary }]}>Action Items & Checklist</Text>
        </View>
        <Text style={[styles.stats, { color: semantic.textSecondary }]}>
          {completedCount}/{items.length} ({pct}%)
        </Text>
      </View>

      {items.length > 0 && (
        <View style={[styles.track, { backgroundColor: semantic.surfaceSecondary }]}>
          <View
            style={[styles.fill, { width: `${pct}%`, backgroundColor: semantic.expenseAccent }]}
          />
        </View>
      )}

      <View style={styles.list}>
        {items.map((item, idx) => (
          <View
            key={item.id}
            style={[
              styles.row,
              {
                marginLeft: item.indentLevel === 1 ? 22 : 0,
                backgroundColor: semantic.surfaceSecondary,
                borderColor: semantic.border,
              },
            ]}
          >
            <Pressable
              onPress={() => toggleItem(item.id)}
              style={[
                styles.box,
                {
                  backgroundColor: item.completed ? semantic.primary : 'transparent',
                  borderColor: item.completed ? semantic.primary : semantic.textMuted,
                },
              ]}
            >
              {item.completed && <Check size={11} color="#FFFFFF" strokeWidth={3} />}
            </Pressable>

            <TextInput
              value={item.text}
              onChangeText={(txt) => updateText(item.id, txt)}
              placeholder="Checklist step..."
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.itemInput,
                {
                  color: item.completed ? semantic.textMuted : semantic.textPrimary,
                  textDecorationLine: item.completed ? 'line-through' : 'none',
                },
              ]}
            />

            {onConvertToTask && (
              <Pressable
                onPress={() => {
                  setTaskModalItem(item);
                  setTaskPriority('medium');
                  setTaskDeadline(getTodayDateString());
                }}
                style={[
                  styles.taskPill,
                  {
                    backgroundColor: item.linkedTaskId
                      ? semantic.successBg
                      : semantic.taskPastel,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: ThemeTypography.fonts.displayBold,
                    fontSize: 10.5,
                    color: item.linkedTaskId ? semantic.successText : semantic.primary,
                  }}
                >
                  {item.linkedTaskId ? 'Task Linked' : '+ Task'}
                </Text>
              </Pressable>
            )}

            <Pressable onPress={() => toggleIndent(item.id)} hitSlop={6}>
              <CornerDownRight
                size={13}
                color={item.indentLevel ? semantic.primary : semantic.textMuted}
              />
            </Pressable>
            <Pressable onPress={() => moveItem(idx, -1)} hitSlop={6}>
              <ArrowUp size={13} color={semantic.textMuted} />
            </Pressable>
            <Pressable onPress={() => moveItem(idx, 1)} hitSlop={6}>
              <ArrowDown size={13} color={semantic.textMuted} />
            </Pressable>
            <Pressable onPress={() => removeItem(item.id)} hitSlop={6}>
              <Trash2 size={13} color={semantic.danger} />
            </Pressable>
          </View>
        ))}
      </View>

      <View style={styles.addRow}>
        <TextInput
          value={newItemText}
          onChangeText={setNewItemText}
          onSubmitEditing={addItem}
          placeholder="Add new checklist item..."
          placeholderTextColor={semantic.textMuted}
          style={[
            styles.addInput,
            { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
          ]}
        />
        <Pressable
          onPress={addItem}
          style={[styles.addBtn, { backgroundColor: semantic.primary }]}
        >
          <Plus size={15} color="#FFFFFF" />
          <Text style={styles.addBtnTxt}>Add</Text>
        </Pressable>
      </View>

      <ResponsiveModal
        visible={Boolean(taskModalItem)}
        onClose={() => setTaskModalItem(null)}
        title="Convert Checklist Item to Task"
        subtitle={
          taskModalItem?.linkedTaskId
            ? 'Already linked to a Task — confirm only if you want another copy.'
            : 'Creates a trackable task inside AgendaX My Tasks'
        }
        footer={
          <Pressable
            onPress={handleConfirmConvert}
            style={[styles.modalBtn, { backgroundColor: semantic.primary }]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={styles.addBtnTxt}>Create Task</Text>
          </Pressable>
        }
      >
        <View style={{ gap: 12 }}>
          <Text style={{ fontWeight: '700', color: semantic.textPrimary, fontSize: 15 }}>
            {taskModalItem?.text}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['high', 'medium', 'low'] as Priority[]).map((p) => {
              const active = taskPriority === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setTaskPriority(p)}
                  style={[
                    styles.prioChip,
                    {
                      backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : semantic.textPrimary,
                      fontWeight: '600',
                      textTransform: 'capitalize',
                    }}
                  >
                    {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={taskDeadline}
            onChangeText={setTaskDeadline}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={semantic.textMuted}
            style={[
              styles.addInput,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
            ]}
          />
        </View>
      </ResponsiveModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14 },
  stats: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  list: { gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  box: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  taskPill: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  addRow: { flexDirection: 'row', gap: 8 },
  addInput: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 10,
  },
  addBtnTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13, color: '#FFFFFF' },
  modalBtn: {
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  prioChip: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
