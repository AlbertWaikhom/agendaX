import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CalendarDays,
  CheckSquare,
  ChevronRight,
  FileText,
  Link2,
  Search,
  Wallet,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { EventItem, ExpenseItem, NoteItem, TaskItem, UrlItem } from '../../types';
import { useReducedMotion } from '../../hooks/useReducedMotion';

type SearchScope = 'all' | 'task' | 'event' | 'expense' | 'url' | 'note';

interface QuickSearchModalProps {
  visible: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  events: EventItem[];
  expenses?: ExpenseItem[];
  urls?: UrlItem[];
  notes?: NoteItem[];
  currencySymbol?: string;
  onSelectTask: (task: TaskItem) => void;
  onSelectEvent: (event: EventItem) => void;
  onSelectNote?: (note: NoteItem) => void;
  onSelectExpense?: (expense: ExpenseItem) => void;
  onSelectUrl?: (url: UrlItem) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  visible,
  onClose,
  tasks,
  events,
  expenses = [],
  urls = [],
  notes = [],
  currencySymbol = '₹',
  onSelectTask,
  onSelectEvent,
  onSelectNote,
  onSelectExpense,
  onSelectUrl,
}) => {
  const { semantic, isDark } = useTheme();
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const openAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => {}, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) {
      openAnim.setValue(0);
      return;
    }
    if (reduceMotion) {
      openAnim.setValue(1);
      return;
    }
    Animated.timing(openAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [openAnim, reduceMotion, visible]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: Array<{
      id: string;
      type: Exclude<SearchScope, 'all'>;
      title: string;
      subtitle: string;
      color: string;
      raw: any;
    }> = [];

    if (scope === 'all' || scope === 'task') {
      tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.description?.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
        )
        .forEach((t) =>
          matches.push({
            id: `task-${t.id}`,
            type: 'task',
            title: t.title,
            subtitle: `Task • ${t.dueDate || 'No date'}${t.completed ? ' • Done' : ''}`,
            color: '#FB923C',
            raw: t,
          })
        );
    }

    if (scope === 'all' || scope === 'event') {
      events
        .filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.description?.toLowerCase().includes(q) ||
            e.location?.toLowerCase().includes(q)
        )
        .forEach((e) =>
          matches.push({
            id: `event-${e.id}`,
            type: 'event',
            title: e.name,
            subtitle: `Event • ${e.date} ${e.startTime || ''}`,
            color: '#C084FC',
            raw: e,
          })
        );
    }

    if (scope === 'all' || scope === 'expense') {
      expenses
        .filter(
          (ex) =>
            ex.title.toLowerCase().includes(q) ||
            ex.category.toLowerCase().includes(q) ||
            ex.notes?.toLowerCase().includes(q)
        )
        .forEach((ex) =>
          matches.push({
            id: `exp-${ex.id}`,
            type: 'expense',
            title: ex.title,
            subtitle: `Expense • ${currencySymbol}${Number(ex.amount || 0).toLocaleString()} • ${ex.category}`,
            color: '#34D399',
            raw: ex,
          })
        );
    }

    if (scope === 'all' || scope === 'url') {
      urls
        .filter(
          (u) =>
            u.title.toLowerCase().includes(q) ||
            u.url.toLowerCase().includes(q) ||
            u.category.toLowerCase().includes(q)
        )
        .forEach((u) =>
          matches.push({
            id: `url-${u.id}`,
            type: 'url',
            title: u.title,
            subtitle: `URL • ${u.url}`,
            color: '#38BDF8',
            raw: u,
          })
        );
    }

    if (scope === 'all' || scope === 'note') {
      notes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q)
        )
        .forEach((n) =>
          matches.push({
            id: `note-${n.id}`,
            type: 'note',
            title: n.title,
            subtitle: `Note • ${n.category}`,
            color: '#60A5FA',
            raw: n,
          })
        );
    }

    return matches.slice(0, 24);
  }, [currencySymbol, events, expenses, notes, query, scope, tasks, urls]);

  const handleSelect = (item: (typeof results)[number]) => {
    onClose();
    if (item.type === 'task') onSelectTask(item.raw);
    else if (item.type === 'event') onSelectEvent(item.raw);
    else if (item.type === 'note') onSelectNote?.(item.raw);
    else if (item.type === 'expense') onSelectExpense?.(item.raw);
    else if (item.type === 'url') onSelectUrl?.(item.raw);
  };

  const renderTypeIcon = (type: Exclude<SearchScope, 'all'>, color: string) => {
    if (type === 'task') return <CheckSquare size={16} color={color} />;
    if (type === 'event') return <CalendarDays size={16} color={color} />;
    if (type === 'expense') return <Wallet size={16} color={color} />;
    if (type === 'url') return <Link2 size={16} color={color} />;
    return <FileText size={16} color={color} />;
  };

  const filters: Array<{ id: SearchScope; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'task', label: 'Tasks' },
    { id: 'event', label: 'Events' },
    { id: 'expense', label: 'Expenses' },
    { id: 'url', label: 'URLs' },
    { id: 'note', label: 'Notes' },
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: semantic.overlay }]}
          onPress={onClose}
          accessibilityLabel="Close search"
        />
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: semantic.surface,
              borderColor: semantic.border,
              ...(isDark ? {} : ThemeShadows.lg),
            },
            {
              opacity: openAnim,
              transform: [
                {
                  translateY: openAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-16, 0],
                  }),
                },
                {
                  scale: openAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.97, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View>
            {/* Search Bar */}
            <View style={[styles.inputRow, { borderBottomColor: semantic.divider }]}>
              <Search size={18} color={semantic.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search tasks, events, expenses, URLs, notes..."
                placeholderTextColor={semantic.textMuted}
                style={[styles.input, { color: semantic.textPrimary }]}
                autoFocus
                returnKeyType="search"
              />
              {!!query && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <X size={16} color={semantic.textMuted} />
                </Pressable>
              )}
              <Pressable
                onPress={onClose}
                style={[styles.doneBtn, { backgroundColor: semantic.taskPastel }]}
              >
                <Text style={[styles.doneText, { color: semantic.primary }]}>Close</Text>
              </Pressable>
            </View>

            {/* Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.filterRow, { borderBottomColor: semantic.divider }]}
            >
              {filters.map((f) => {
                const active = scope === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setScope(f.id)}
                    style={[
                      styles.filterPill,
                      { backgroundColor: semantic.surfaceSecondary },
                      active && {
                        backgroundColor: semantic.taskPastel,
                        borderWidth: 1,
                        borderColor: `${semantic.primary}55`,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        { color: active ? semantic.primary : semantic.textSecondary },
                        active && { fontFamily: ThemeTypography.fonts.displayBold },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Results */}
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
              style={styles.list}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Text style={[styles.emptyText, { color: semantic.textMuted }]}>
                    {query.trim()
                      ? 'No matching workspace items found.'
                      : 'Start typing to search your local AgendaX workspace.'}
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleSelect(item)}
                  style={({ pressed }) => [
                    styles.resultRow,
                    pressed && { backgroundColor: semantic.surfaceSecondary },
                  ]}
                >
                  <View style={[styles.itemIcon, { backgroundColor: `${item.color}1C` }]}>
                    {renderTypeIcon(item.type, item.color)}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.itemTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.itemSub, { color: semantic.textSecondary }]} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <ChevronRight size={15} color={semantic.textMuted} />
                </Pressable>
              )}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 42,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '78%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 16,
    paddingVertical: 4,
  },
  doneBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  doneText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
  },
  filterText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  list: {
    maxHeight: 380,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 12,
  },
  itemIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 14,
  },
  itemSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    marginTop: 1,
  },
  emptyWrap: {
    paddingVertical: 36,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
    textAlign: 'center',
  },
});
