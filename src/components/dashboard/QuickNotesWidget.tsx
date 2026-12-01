import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, FileText, MoreHorizontal, Pin, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { NoteItem } from '../../types';
import { formatDatePretty } from '../../utils';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { EmptyState } from './EmptyState';

interface QuickNotesWidgetProps {
  notes: NoteItem[];
  compact?: boolean;
  fillHeight?: boolean;
  delay?: number;
  onViewAll: () => void;
  onCreateNote: () => void;
  onOpenNote: (note: NoteItem) => void;
  onTogglePin: (id: string) => void;
  onDeleteNote: (id: string) => void;
}

export const QuickNotesWidget: React.FC<QuickNotesWidgetProps> = React.memo(
  ({
    notes,
    compact = false,
    fillHeight = false,
    delay = 310,
    onViewAll,
    onCreateNote,
    onOpenNote,
    onTogglePin,
    onDeleteNote,
  }) => {
    const { semantic } = useTheme();
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const recentNotes = notes.slice(0, 3);

    return (
      <AnimatedContainer delay={delay} compact={compact} fillHeight={fillHeight}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View style={[styles.iconBox, { backgroundColor: semantic.notePastel }]}>
              <FileText size={16} color={semantic.noteAccent} strokeWidth={2.2} />
            </View>
            <Text style={[styles.title, { color: semantic.textPrimary }]}>Quick Notes</Text>
          </View>

          <Pressable onPress={onViewAll} style={styles.viewAllBtn} hitSlop={8}>
            <Text style={[styles.viewAllText, { color: semantic.primary }]}>View All</Text>
            <ChevronRight size={14} color={semantic.primary} />
          </Pressable>
        </View>

        {recentNotes.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} color={semantic.noteAccent} strokeWidth={2} />}
            title="Capture your first note"
            subtitle="Jot down project roadmaps, ideas, or meeting notes in your private workspace."
            actionLabel="Create Note"
            onAction={onCreateNote}
            accentColor={semantic.noteAccent}
            compact={compact}
          />
        ) : (
          <View style={styles.list}>
            {recentNotes.map((note) => {
              const accent = note.color || semantic.noteAccent;
              const menuVisible = openMenuId === note.id;

              return (
                <View key={note.id} style={styles.noteWrap}>
                  <Pressable
                    onPress={() => {
                      setOpenMenuId(null);
                      onOpenNote(note);
                    }}
                    style={({ pressed }) => [
                      styles.noteCard,
                      {
                        backgroundColor: semantic.surfaceSecondary,
                        borderColor: semantic.border,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View
                      style={[
                        styles.noteIconBox,
                        { backgroundColor: `${accent}20`, borderColor: `${accent}45` },
                      ]}
                    >
                      <FileText size={15} color={accent} strokeWidth={2.2} />
                    </View>

                    <View style={styles.noteTextCol}>
                      <View style={styles.noteTitleLine}>
                        <Text style={[styles.noteTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                          {note.title}
                        </Text>
                        {note.pinned && <Pin size={12} color={semantic.warning} strokeWidth={2.2} />}
                      </View>
                      <Text style={[styles.notePreview, { color: semantic.textSecondary }]} numberOfLines={1}>
                        {note.content || note.category}
                      </Text>
                    </View>

                    <Text style={[styles.noteDate, { color: semantic.textMuted }]}>
                      {formatDatePretty((note.updatedAt || note.createdAt).slice(0, 10))}
                    </Text>

                    <Pressable
                      onPress={() => setOpenMenuId((prev) => (prev === note.id ? null : note.id))}
                      hitSlop={8}
                      style={styles.moreBtn}
                      accessibilityLabel={`More options for ${note.title}`}
                    >
                      <MoreHorizontal size={16} color={semantic.textMuted} />
                    </Pressable>
                  </Pressable>

                  {menuVisible && (
                    <View
                      style={[
                        styles.inlineMenu,
                        { backgroundColor: semantic.surface, borderColor: semantic.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => {
                          setOpenMenuId(null);
                          onTogglePin(note.id);
                        }}
                        style={styles.menuItem}
                      >
                        <Pin size={13} color={semantic.warning} />
                        <Text style={[styles.menuItemText, { color: semantic.textPrimary }]}>
                          {note.pinned ? 'Unpin' : 'Pin'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setOpenMenuId(null);
                          onDeleteNote(note.id);
                        }}
                        style={styles.menuItem}
                      >
                        <Trash2 size={13} color={semantic.danger} />
                        <Text style={[styles.menuItemText, { color: semantic.danger }]}>Delete</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </AnimatedContainer>
    );
  }
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  viewAllText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  list: {
    gap: 8,
  },
  noteWrap: {
    position: 'relative',
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
  },
  noteIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  noteTextCol: {
    flex: 1,
    minWidth: 0,
  },
  noteTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
    flexShrink: 1,
  },
  notePreview: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    marginTop: 1,
  },
  noteDate: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
    flexShrink: 0,
  },
  moreBtn: {
    padding: 4,
    flexShrink: 0,
  },
  inlineMenu: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  menuItemText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
});
