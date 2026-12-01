import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BookOpen,
  CheckSquare,
  Code2,
  FileText,
  Layers,
  Paintbrush,
  PenTool,
  Sparkles,
  Table2,
  Users,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { NoteTemplateItem, NoteType } from '../../types/note';
import { BUILTIN_NOTE_TEMPLATES } from '../../data/noteTemplates';
import { ThemeTypography } from '../../theme';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface NewNotePickerModalProps {
  visible: boolean;
  isMobile: boolean;
  customTemplates: NoteTemplateItem[];
  onClose: () => void;
  onSelectType: (type: NoteType) => void;
  onSelectTemplate: (tpl: NoteTemplateItem) => void;
}

const NOTE_TYPES: Array<{
  id: NoteType;
  label: string;
  desc: string;
  Icon: any;
  color: string;
  tabletOnly?: boolean;
}> = [
  { id: 'text', label: 'Blank Text Note', desc: 'Clean rich-text workspace', Icon: FileText, color: '#635BDB' },
  { id: 'handwritten', label: 'Handwritten Note', desc: 'Stylus writing & digital paper', Icon: PenTool, color: '#4379DE', tabletOnly: true },
  { id: 'drawing', label: 'Drawing Canvas', desc: 'Sketches, shapes & diagrams', Icon: Sparkles, color: '#9B6BE8', tabletOnly: true },
  { id: 'painting', label: 'Painting Canvas', desc: 'Brushes & layered studio', Icon: Paintbrush, color: '#EF6575', tabletOnly: true },
  { id: 'checklist', label: 'Checklist Note', desc: 'Tasks & trackable progress', Icon: CheckSquare, color: '#27BF91' },
  { id: 'table', label: 'Table Note', desc: 'Structured budgets & planners', Icon: Table2, color: '#0EA5E9' },
  { id: 'meeting', label: 'Meeting Notes', desc: 'Agenda, takeaways & actions', Icon: Users, color: '#F5B942' },
  { id: 'journal', label: 'Journal', desc: 'Daily reflection & gratitude', Icon: BookOpen, color: '#F97316' },
  { id: 'code', label: 'Code Note', desc: 'Offline syntax highlighting', Icon: Code2, color: '#8B5CF6' },
  { id: 'mixed', label: 'Mixed Content', desc: 'Combine text, tables & strokes', Icon: Layers, color: '#14B8A6' },
];

export const NewNotePickerModal: React.FC<NewNotePickerModalProps> = ({
  visible,
  isMobile,
  customTemplates,
  onClose,
  onSelectType,
  onSelectTemplate,
}) => {
  const { semantic } = useTheme();
  const [group, setGroup] = useState<string>('All');

  const visibleTypes = useMemo(
    () => NOTE_TYPES.filter((t) => !(isMobile && t.tabletOnly)),
    [isMobile]
  );

  const allTemplates = useMemo(() => {
    const combined = [...customTemplates, ...BUILTIN_NOTE_TEMPLATES];
    return combined.filter((tpl) => {
      if (isMobile && tpl.tabletOnly) return false;
      if (group === 'All') return true;
      return tpl.group === group;
    });
  }, [customTemplates, group, isMobile]);

  const groups = isMobile
    ? ['All', 'Productivity', 'Professional', 'Education', 'Personal', 'Custom']
    : ['All', 'Productivity', 'Professional', 'Education', 'Personal', 'Creative', 'Custom'];

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Create New Note"
      subtitle={
        isMobile
          ? 'Choose a note format or start from an offline template'
          : 'Pick a text, stylus, drawing, painting, or template layout'
      }
    >
      <View style={styles.body}>
        <Text style={[styles.secHead, { color: semantic.textSecondary }]}>Note Type</Text>
        <View style={styles.typesGrid}>
          {visibleTypes.map((nt) => {
            const IconComp = nt.Icon;
            return (
              <Pressable
                key={nt.id}
                onPress={() => {
                  onSelectType(nt.id);
                  onClose();
                }}
                style={[
                  styles.typeCard,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <View style={[styles.typeIcon, { backgroundColor: `${nt.color}20` }]}>
                  <IconComp size={17} color={nt.color} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.typeTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                    {nt.label}
                  </Text>
                  <Text style={[styles.typeDesc, { color: semantic.textMuted }]} numberOfLines={1}>
                    {nt.desc}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.secHead, { color: semantic.textSecondary, marginTop: 6 }]}>
          Offline Template Gallery
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.grpRow}>
          {groups.map((g) => {
            const active = group === g;
            return (
              <Pressable
                key={g}
                onPress={() => setGroup(g)}
                style={[
                  styles.grpChip,
                  {
                    backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                    borderColor: active ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: ThemeTypography.fonts.displaySemiBold,
                    fontSize: 11.5,
                    color: active ? '#FFFFFF' : semantic.textPrimary,
                  }}
                >
                  {g}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.tplList}>
          {allTemplates.map((tpl) => (
            <Pressable
              key={tpl.id}
              onPress={() => {
                onSelectTemplate(tpl);
                onClose();
              }}
              style={[
                styles.tplCard,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.tplName, { color: semantic.textPrimary }]}>{tpl.name}</Text>
                <Text style={[styles.tplDesc, { color: semantic.textSecondary }]}>
                  {tpl.description}
                </Text>
              </View>
              <View style={[styles.grpBadge, { backgroundColor: semantic.taskPastel }]}>
                <Text style={[styles.grpBadgeTxt, { color: semantic.primary }]}>
                  {tpl.group}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </ResponsiveModal>
  );
};

const styles = StyleSheet.create({
  body: { gap: 10 },
  secHead: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5 },
  typesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeCard: {
    width: '48.6%',
    minWidth: 165,
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  typeIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  typeTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13 },
  typeDesc: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11 },
  grpRow: { gap: 6 },
  grpChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  tplList: { gap: 8 },
  tplCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  tplName: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
  tplDesc: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11.5, marginTop: 2 },
  grpBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  grpBadgeTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 10.5 },
});
