import React, { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  Archive,
  Check,
  CheckSquare,
  Code2,
  CopyPlus,
  Download,
  FileText,
  MoreHorizontal,
  PenTool,
  Pin,
  Star,
  Table2,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { NoteItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { formatDatePretty } from '../../utils';

interface NoteCardProps {
  note: NoteItem;
  notebookName?: string;
  compact?: boolean;
  onPress: () => void;
  onTogglePin: () => void;
  onToggleBookmark: () => void;
  onDuplicate: () => void;
  onArchive: () => void;
  onExport: () => void;
  onDelete: () => void;
}

const NOTE_TYPE_LABEL: Record<string, string> = {
  text: 'Text Note',
  handwritten: 'Handwritten',
  drawing: 'Sketch Note',
  painting: 'Painting',
  checklist: 'Checklist Note',
  table: 'Table Note',
  meeting: 'Meeting Notes',
  journal: 'Journal',
  code: 'Code Note',
  mixed: 'Mixed Note',
};

export const NoteCard: React.FC<NoteCardProps> = React.memo(
  ({
    note,
    notebookName,
    compact = false,
    onPress,
    onTogglePin,
    onToggleBookmark,
    onDuplicate,
    onArchive,
    onExport,
    onDelete,
  }) => {
    const { semantic, isDark } = useTheme();
    const [menuOpen, setMenuOpen] = useState(false);

    const accent = note.color || semantic.noteAccent;
    const firstPageWithStrokes = useMemo(
      () => (note.pages || []).find((p) => p.strokes && p.strokes.length > 0),
      [note.pages]
    );

    const checklistStats = useMemo(() => {
      const list = note.checklists || [];
      if (list.length === 0) return null;
      const done = list.filter((c) => c.completed).length;
      return {
        items: list.slice(0, 4),
        done,
        total: list.length,
        pct: Math.round((done / list.length) * 100),
      };
    }, [note.checklists]);

    const firstTable = note.tables?.[0];

    const renderTypeIcon = () => {
      switch (note.noteType) {
        case 'checklist':
          return <CheckSquare size={12} color={semantic.textMuted} />;
        case 'table':
          return <Table2 size={12} color={semantic.textMuted} />;
        case 'handwritten':
        case 'drawing':
        case 'painting':
          return <PenTool size={12} color={semantic.textMuted} />;
        case 'code':
          return <Code2 size={12} color={semantic.textMuted} />;
        default:
          return <FileText size={12} color={semantic.textMuted} />;
      }
    };

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: semantic.surface,
            borderColor: note.pinned ? `${accent}55` : semantic.border,
            opacity: pressed ? 0.94 : 1,
          },
          !isDark && ThemeShadows.sm,
        ]}
      >
        {/* Top Row: Category Badge + Star / Pin / More */}
        <View style={styles.topRow}>
          <View style={styles.catGroup}>
            <View
              style={[
                styles.catPill,
                { backgroundColor: `${accent}18`, borderColor: `${accent}30` },
              ]}
            >
              <Text style={[styles.catText, { color: accent }]} numberOfLines={1}>
                {note.category}
              </Text>
            </View>
            {!!notebookName && (
              <Text style={[styles.nbText, { color: semantic.textMuted }]} numberOfLines={1}>
                {notebookName}
              </Text>
            )}
          </View>

          <View style={styles.topActions}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleBookmark();
              }}
              hitSlop={8}
              style={[
                styles.iconBtn,
                note.bookmarked && { backgroundColor: semantic.warningBg },
              ]}
            >
              <Star
                size={14}
                color={note.bookmarked ? semantic.noteAccent : semantic.textMuted}
                fill={note.bookmarked ? semantic.noteAccent : 'transparent'}
              />
            </Pressable>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onTogglePin();
              }}
              hitSlop={8}
              style={[
                styles.iconBtn,
                note.pinned && { backgroundColor: semantic.taskPastel },
              ]}
            >
              <Pin
                size={13}
                color={note.pinned ? semantic.primary : semantic.textMuted}
              />
            </Pressable>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setMenuOpen((o) => !o);
              }}
              hitSlop={8}
              style={styles.iconBtn}
            >
              <MoreHorizontal size={15} color={semantic.textMuted} />
            </Pressable>
          </View>
        </View>

        {menuOpen && (
          <View
            style={[
              styles.menuDrop,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
              ThemeShadows.md,
            ]}
          >
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onDuplicate();
              }}
              style={styles.menuItem}
            >
              <CopyPlus size={13} color={semantic.textPrimary} />
              <Text style={[styles.menuTxt, { color: semantic.textPrimary }]}>Duplicate</Text>
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onExport();
              }}
              style={styles.menuItem}
            >
              <Download size={13} color={semantic.primary} />
              <Text style={[styles.menuTxt, { color: semantic.textPrimary }]}>Export Note</Text>
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onArchive();
              }}
              style={styles.menuItem}
            >
              <Archive size={13} color={semantic.warningText} />
              <Text style={[styles.menuTxt, { color: semantic.textPrimary }]}>
                {note.archived ? 'Restore' : 'Archive'}
              </Text>
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onDelete();
              }}
              style={styles.menuItem}
            >
              <Trash2 size={13} color={semantic.danger} />
              <Text style={[styles.menuTxt, { color: semantic.danger }]}>Delete</Text>
            </Pressable>
          </View>
        )}

        {/* Title */}
        <Text style={[styles.title, { color: semantic.textPrimary }]} numberOfLines={1}>
          {note.title}
        </Text>

        {/* Intelligent Preview Block */}
        {!compact && firstPageWithStrokes ? (
          <View
            style={[
              styles.sketchPreview,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Svg viewBox="0 0 800 500" style={{ width: '100%', height: 108 }}>
              {firstPageWithStrokes.strokes.slice(0, 45).map((st) => {
                if (!st.points || st.points.length === 0) return null;
                const d = st.points
                  .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(0)} ${pt.y.toFixed(0)}`)
                  .join(' ');
                return (
                  <Path
                    key={st.id}
                    d={d}
                    stroke={st.color}
                    strokeWidth={Math.max(2, st.thickness)}
                    strokeOpacity={st.opacity}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}
            </Svg>
          </View>
        ) : !compact && checklistStats ? (
          <View style={styles.checklistWrap}>
            {checklistStats.items.map((item) => (
              <View key={item.id} style={styles.checkRow}>
                <View
                  style={[
                    styles.checkBox,
                    {
                      backgroundColor: item.completed ? semantic.primary : 'transparent',
                      borderColor: item.completed ? semantic.primary : semantic.textMuted,
                    },
                  ]}
                >
                  {item.completed && <Check size={9} color="#FFFFFF" strokeWidth={3} />}
                </View>
                <Text
                  style={[
                    styles.checkText,
                    {
                      color: item.completed ? semantic.textMuted : semantic.textSecondary,
                      textDecorationLine: item.completed ? 'line-through' : 'none',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.text}
                </Text>
              </View>
            ))}
            <View style={styles.progressRow}>
              <View style={[styles.progTrack, { backgroundColor: semantic.surfaceSecondary }]}>
                <View
                  style={[
                    styles.progFill,
                    { width: `${checklistStats.pct}%`, backgroundColor: semantic.primary },
                  ]}
                />
              </View>
              <Text style={[styles.progLbl, { color: semantic.textMuted }]}>
                {checklistStats.done}/{checklistStats.total} ({checklistStats.pct}%)
              </Text>
            </View>
          </View>
        ) : !compact && firstTable ? (
          <View
            style={[
              styles.miniTable,
              { borderColor: semantic.border, backgroundColor: semantic.surfaceSecondary },
            ]}
          >
            <View style={[styles.mtHead, { borderBottomColor: semantic.border }]}>
              {firstTable.headers.slice(0, 4).map((h, i) => (
                <Text
                  key={i}
                  style={[styles.mtCellHead, { color: semantic.textPrimary }]}
                  numberOfLines={1}
                >
                  {h}
                </Text>
              ))}
            </View>
            {firstTable.rows.slice(0, 3).map((r, ri) => (
              <View
                key={ri}
                style={[
                  styles.mtRow,
                  ri < Math.min(2, firstTable.rows.length - 1) && {
                    borderBottomWidth: 1,
                    borderBottomColor: semantic.divider,
                  },
                ]}
              >
                {r.slice(0, 4).map((cell, ci) => (
                  <Text
                    key={ci}
                    style={[styles.mtCell, { color: semantic.textSecondary }]}
                    numberOfLines={1}
                  >
                    {cell}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ) : note.noteType === 'code' ? (
          <View style={[styles.codePreview, { backgroundColor: '#172033' }]}>
            <Text style={styles.codePreviewText} numberOfLines={3}>
              {note.content || '// Code snippet'}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            {!!note.attachments?.find((a) => a.kind === 'image')?.uri && (
              <Image
                source={{ uri: note.attachments.find((a) => a.kind === 'image')!.uri }}
                style={styles.thumbImg}
                resizeMode="cover"
              />
            )}
            <Text
              style={[styles.bodyPreview, { color: semantic.textSecondary }]}
              numberOfLines={compact ? 2 : 3}
            >
              {note.content || 'Empty note'}
            </Text>
          </View>
        )}

        {!!note.tags && note.tags.length > 0 && (
          <View style={styles.tagsRow}>
            {note.tags.slice(0, 3).map((t) => (
              <View key={t} style={[styles.tagChip, { backgroundColor: semantic.surfaceSecondary }]}>
                <Text style={[styles.tagTxt, { color: semantic.textSecondary }]}>#{t}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer */}
        <View style={[styles.footer, { borderTopColor: semantic.divider }]}>
          <View style={styles.typeRow}>
            {renderTypeIcon()}
            <Text style={[styles.footText, { color: semantic.textMuted }]}>
              {NOTE_TYPE_LABEL[note.noteType || 'text'] || 'Text Note'}
            </Text>
          </View>
          <Text style={[styles.footText, { color: semantic.textMuted }]}>
            Edited {formatDatePretty(note.updatedAt.slice(0, 10))}
          </Text>
        </View>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 9,
    position: 'relative',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  catGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  catPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 135,
  },
  catText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  nbText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
    flexShrink: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuDrop: {
    position: 'absolute',
    top: 42,
    right: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 5,
    zIndex: 40,
    minWidth: 140,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
  },
  menuTxt: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  bodyPreview: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  sketchPreview: {
    borderRadius: 11,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 4,
  },
  checklistWrap: {
    gap: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  checkBox: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  progTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progFill: {
    height: '100%',
    borderRadius: 3,
  },
  progLbl: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  miniTable: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mtHead: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderBottomWidth: 1,
    gap: 6,
  },
  mtCellHead: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
  },
  mtRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 6,
  },
  mtCell: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
  },
  codePreview: {
    borderRadius: 10,
    padding: 10,
  },
  codePreviewText: {
    fontFamily: ThemeTypography.fonts.mono,
    fontSize: 11.5,
    color: '#E2E8F0',
  },
  thumbImg: {
    width: '100%',
    height: 82,
    borderRadius: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  tagChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagTxt: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 10.5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    marginTop: 2,
    borderTopWidth: 1,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
  },
});
