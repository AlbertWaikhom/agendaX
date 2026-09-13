import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { TaskItem, EventItem, NoteItem } from '../../types';
import { Typography, BorderRadius, Spacing } from '../../constants/theme';

interface QuickSearchModalProps {
  visible: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  events: EventItem[];
  notes?: NoteItem[];
  onSelectTask: (task: TaskItem) => void;
  onSelectEvent: (event: EventItem) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  visible,
  onClose,
  tasks,
  events,
  notes = [],
  onSelectTask,
  onSelectEvent,
}) => {
  const { colors, isDark } = useTheme();
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const taskMatches = tasks
      .filter(t => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q))
      .map(t => ({ id: `task-${t.id}`, type: 'task' as const, title: t.title, subtitle: t.dueDate || 'No due date', raw: t }));

    const eventMatches = events
      .filter(e => e.name.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q) || e.location?.toLowerCase().includes(q))
      .map(e => ({ id: `event-${e.id}`, type: 'event' as const, title: e.name, subtitle: `${e.date} • ${e.startTime || ''}`, raw: e }));

    return [...taskMatches, ...eventMatches].slice(0, 15);
  }, [query, tasks, events]);

  const handleSelect = (item: any) => {
    Haptics.selectionAsync().catch(() => {});
    onClose();
    if (item.type === 'task') {
      onSelectTask(item.raw);
    } else if (item.type === 'event') {
      onSelectEvent(item.raw);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modalCard, { backgroundColor: isDark ? colors.surface : '#FFFFFF', borderColor: colors.glassBorder }]}>
          {/* Header Search Input */}
          <View style={[styles.inputRow, { backgroundColor: isDark ? colors.surfaceHighlight : '#F1F5F9' }]}>
            <Ionicons name="search" size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Search tasks, events, and notes..."
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoFocus
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                onClose();
              }}
              style={styles.closeBtn}
            >
              <Text style={[styles.closeBtnText, { color: colors.primaryLight }]}>Done</Text>
            </TouchableOpacity>
          </View>

          {/* Results List */}
          <FlatList
            data={filteredItems}
            keyExtractor={item => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              query.trim() ? (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>No matching items found</Text>
                </View>
              ) : (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>Type to search across AgendaX</Text>
                </View>
              )
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleSelect(item)}
                style={[styles.resultItem, { borderBottomColor: colors.divider }]}
              >
                <View
                  style={[
                    styles.itemIconBox,
                    { backgroundColor: item.type === 'task' ? `${colors.primary}20` : `${colors.accentPurple || '#8B5CF6'}20` },
                  ]}
                >
                  <Ionicons
                    name={item.type === 'task' ? 'checkbox-outline' : 'calendar-outline'}
                    size={16}
                    color={item.type === 'task' ? colors.primaryLight : (colors.accentPurple || '#8B5CF6')}
                  />
                </View>
                <View style={styles.itemTextCol}>
                  <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 16,
  },
  modalCard: {
    borderRadius: BorderRadius.xxl,
    overflow: 'hidden',
    maxHeight: '80%',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.sm + 1,
    padding: 0,
  },
  closeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  closeBtnText: {
    fontFamily: Typography.fontFamily,
    fontSize: 14,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  itemIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTextCol: {
    flex: 1,
  },
  itemTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemSub: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
  },
});
