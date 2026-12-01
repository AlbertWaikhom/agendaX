import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  Bold,
  Bookmark,
  Check,
  CheckSquare,
  ChevronRight,
  Code2,
  CopyPlus,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  Highlighter,
  History,
  Image as ImageIcon,
  Italic,
  Layers,
  Lasso,
  List,
  Lock,
  Maximize2,
  Minimize2,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  Pencil,
  Plus,
  Redo2,
  Shapes,
  Sparkles,
  Star,
  StickyNote,
  Table2,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  NoteChecklistItem,
  NoteLayer,
  NotePage,
  NoteRevision,
  NoteShapeObject,
  NoteStroke,
  NoteTableData,
  NoteTemplateItem,
  NotebookItem,
  PaperStyle,
  ShapeKind,
  StylusToolType,
} from '../../types/note';
import { NoteItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { NOTE_CATEGORIES, createBlankPage } from '../../services/noteService';
import { BUILTIN_NOTE_TEMPLATES } from '../../data/noteTemplates';
import { exportNoteDocuments, NoteExportFormat } from '../../services/noteExportService';
import { registerBackupFlushHook } from '../../services/backup/databaseSnapshot.service';
import { generateUniqueId } from '../../utils';
import { StylusCanvas } from './StylusCanvas';
import { ChecklistEditor } from './ChecklistEditor';
import { TableEditor } from './TableEditor';
import { CodeHighlightBlock, SUPPORTED_CODE_LANGUAGES } from './CodeHighlightBlock';
import { ResponsiveModal } from '../ui/ResponsiveModal';

type EditorMode = 'type' | 'write' | 'draw' | 'paint' | 'checklist' | 'table';

const PALETTE_COLORS = [
  '#172033', '#FFFFFF', '#4379DE', '#635BDB', '#9B6BE8', '#EF6575',
  '#27BF91', '#F5B942', '#F97316', '#EC4899', '#0EA5E9', '#78350F', '#68758B',
];

const PAPER_STYLES: Array<{ id: PaperStyle; label: string }> = [
  { id: 'blank', label: 'Blank' },
  { id: 'cream', label: 'Cream' },
  { id: 'dark', label: 'Dark' },
  { id: 'ruled', label: 'Ruled' },
  { id: 'wide_ruled', label: 'Wide Ruled' },
  { id: 'narrow_ruled', label: 'Narrow' },
  { id: 'grid', label: 'Grid' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'graph', label: 'Graph' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'cornell', label: 'Cornell' },
  { id: 'music_staff', label: 'Music' },
  { id: 'planner', label: 'Planner' },
];

const PENCIL_SUBTYPES: Array<{ id: StylusToolType; label: string }> = [
  { id: 'hb_pencil', label: 'HB' },
  { id: '2b_pencil', label: '2B' },
  { id: '4b_pencil', label: '4B' },
  { id: '6b_pencil', label: '6B' },
  { id: 'mechanical_pencil', label: 'Mech' },
  { id: 'fine_pencil', label: 'Fine' },
];

const PEN_SUBTYPES: Array<{ id: StylusToolType; label: string }> = [
  { id: 'ballpoint_pen', label: 'Ballpoint' },
  { id: 'fountain_pen', label: 'Fountain' },
  { id: 'gel_pen', label: 'Gel' },
  { id: 'fine_liner', label: 'Liner' },
  { id: 'calligraphy_pen', label: 'Calligraphy' },
  { id: 'technical_pen', label: 'Technical' },
];

const BRUSH_SUBTYPES: Array<{ id: StylusToolType; label: string }> = [
  { id: 'basic_brush', label: 'Basic' },
  { id: 'round_brush', label: 'Round' },
  { id: 'flat_brush', label: 'Flat' },
  { id: 'airbrush', label: 'Airbrush' },
  { id: 'watercolour_brush', label: 'Watercolour' },
  { id: 'acrylic_brush', label: 'Acrylic' },
  { id: 'charcoal_brush', label: 'Charcoal' },
  { id: 'spray_brush', label: 'Spray' },
];

const SHAPE_KINDS: Array<{ id: ShapeKind; label: string }> = [
  { id: 'line', label: 'Line' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'rounded_rect', label: 'Box' },
  { id: 'circle', label: 'Circle' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'flowchart_decision', label: 'Diamond' },
];

interface TabletNoteEditorProps {
  note: NoteItem;
  notebooks: NotebookItem[];
  onClose: () => void;
  onDiscardNew?: () => void;
  onApplyTemplate?: (tpl: NoteTemplateItem) => void;
  isNewDraft?: boolean;
}

export const TabletNoteEditor: React.FC<TabletNoteEditorProps> = ({
  note,
  notebooks,
  onClose,
  onDiscardNew,
  isNewDraft = false,
}) => {
  const { semantic, isDark } = useTheme();
  const {
    stylusPrefs,
    updateStylusPreferences,
    updateNote,
    saveCustomNoteTemplate,
    saveNoteRevision,
    getNoteRevisions,
    addTask,
  } = useWorkspace();

  const initialMode: EditorMode =
    note.noteType === 'handwritten'
      ? 'write'
      : note.noteType === 'drawing'
      ? 'draw'
      : note.noteType === 'painting'
      ? 'paint'
      : note.noteType === 'checklist'
      ? 'checklist'
      : note.noteType === 'table'
      ? 'table'
      : 'type';

  const [mode, setMode] = useState<EditorMode>(initialMode);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState(note.category || 'General');
  const [notebookId, setNotebookId] = useState<string | undefined>(note.notebookId);
  const [bookmarked, setBookmarked] = useState(Boolean(note.bookmarked));
  const [tagsText, setTagsText] = useState((note.tags || []).join(', '));
  const [codeLanguage, setCodeLanguage] = useState(note.codeLanguage || 'typescript');

  const initialPages = useMemo<NotePage[]>(
    () => (note.pages && note.pages.length > 0 ? note.pages : [createBlankPage('ruled', 'Page 1')]),
    [note.pages]
  );

  const [pages, setPages] = useState<NotePage[]>(initialPages);
  const [activePageId, setActivePageId] = useState<string>(
    note.activePageId || initialPages[0].id
  );
  const [checklists, setChecklists] = useState<NoteChecklistItem[]>(note.checklists || []);
  const [tables, setTables] = useState<NoteTableData[]>(note.tables || []);
  const [attachments, setAttachments] = useState(note.attachments || []);

  // Bounded Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState<Array<{ content: string; pages: NotePage[]; checklists: NoteChecklistItem[]; tables: NoteTableData[] }>>([]);
  const [redoStack, setRedoStack] = useState<Array<{ content: string; pages: NotePage[]; checklists: NoteChecklistItem[]; tables: NoteTableData[] }>>([]);

  const [zoom, setZoom] = useState(1);
  const [panelOpen, setPanelOpen] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [activeShapeKind, setActiveShapeKind] = useState<ShapeKind>('rounded_rect');
  const [hexDraft, setHexDraft] = useState(stylusPrefs.color);
  const [paperMenuOpen, setPaperMenuOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [revisionsList, setRevisionsList] = useState<NoteRevision[]>([]);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) || pages[0],
    [activePageId, pages]
  );

  const pushHistory = () => {
    setUndoStack((prev) =>
      [...prev.slice(-19), { content, pages, checklists, tables }]
    );
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { content, pages, checklists, tables }]);
    setUndoStack((u) => u.slice(0, -1));
    setContent(prev.content);
    setPages(prev.pages);
    setChecklists(prev.checklists);
    setTables(prev.tables);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { content, pages, checklists, tables }]);
    setRedoStack((r) => r.slice(0, -1));
    setContent(next.content);
    setPages(next.pages);
    setChecklists(next.checklists);
    setTables(next.tables);
  };

  const buildSnapshotNote = (): NoteItem => ({
    ...note,
    title: title.trim() || 'Untitled Note',
    content,
    category,
    notebookId,
    bookmarked,
    tags: tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    codeLanguage,
    pages,
    activePageId: activePage.id,
    checklists,
    tables,
    attachments,
    updatedAt: new Date().toISOString(),
  });

  // Debounced background autosave + backup flush barrier
  const firstRenderRef = useRef(true);
  const latestFlushRef = useRef<() => Promise<void>>(async () => {});
  latestFlushRef.current = async () => {
    const ok = await updateNote(buildSnapshotNote());
    setSaveState(ok ? 'saved' : 'error');
  };

  useEffect(() => {
    return registerBackupFlushHook(() => latestFlushRef.current());
  }, []);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setSaveState('saving');
    const timer = setTimeout(async () => {
      const ok = await updateNote(buildSnapshotNote());
      setSaveState(ok ? 'saved' : 'error');
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, category, notebookId, bookmarked, tagsText, pages, checklists, tables, attachments, codeLanguage]);

  const handleManualSave = async () => {
    setSaveState('saving');
    const snap = buildSnapshotNote();
    const ok = await updateNote(snap);
    if (ok) {
      await saveNoteRevision(snap);
      setSaveState('saved');
    } else {
      setSaveState('error');
    }
  };

  const updateActivePage = (updater: (p: NotePage) => NotePage) => {
    pushHistory();
    setPages((prev) => prev.map((p) => (p.id === activePage.id ? updater(p) : p)));
  };

  const handleInsertImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        setAttachments((prev) => [
          ...prev,
          {
            id: generateUniqueId('img'),
            kind: 'image',
            name: asset.fileName || 'Attached Image',
            uri: asset.uri,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {}
  };

  const appendMarkdownSnippet = (snippet: string) => {
    pushHistory();
    setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const isPencilGroup = stylusPrefs.tool.includes('pencil');
  const isPenGroup = stylusPrefs.tool.includes('pen');
  const isBrushGroup = stylusPrefs.tool.includes('brush');

  const toolButtonBar = (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={[
        styles.stylusPanel,
        { backgroundColor: semantic.surface, borderColor: semantic.border },
        !isDark && ThemeShadows.md,
      ]}
      contentContainerStyle={styles.stylusPanelContent}
    >
      <View style={styles.panelHead}>
        <View>
          <Text style={[styles.panelTitle, { color: semantic.textPrimary }]}>Stylus Tools</Text>
          <Text style={[styles.panelSub, { color: semantic.textMuted }]}>
            Handwrite, draw, highlight freely
          </Text>
        </View>
        <Pressable onPress={() => setPanelOpen(false)} hitSlop={8}>
          <PanelRightClose size={17} color={semantic.textMuted} />
        </Pressable>
      </View>

      {/* Main 6 Instrument Buttons */}
      <View style={styles.toolGrid}>
        {(
          [
            { id: 'hb_pencil', label: 'Pencil', Icon: Pencil, active: isPencilGroup },
            { id: 'fountain_pen', label: 'Pen', Icon: PenTool, active: isPenGroup },
            { id: 'highlighter', label: 'Highlight', Icon: Highlighter, active: stylusPrefs.tool === 'highlighter' },
            { id: 'marker', label: 'Marker', Icon: Sparkles, active: stylusPrefs.tool === 'marker' },
            { id: 'round_brush', label: 'Brush', Icon: Paintbrush, active: isBrushGroup },
            { id: 'eraser_stroke', label: 'Eraser', Icon: Eraser, active: stylusPrefs.tool.startsWith('eraser') },
          ] as Array<{ id: StylusToolType; label: string; Icon: any; active: boolean }>
        ).map((t) => {
          const IconComp = t.Icon;
          return (
            <Pressable
              key={t.id}
              onPress={() => updateStylusPreferences({ tool: t.id })}
              style={[
                styles.toolTile,
                {
                  backgroundColor: t.active ? semantic.taskPastel : semantic.surfaceSecondary,
                  borderColor: t.active ? semantic.primary : semantic.border,
                },
              ]}
            >
              <IconComp size={16} color={t.active ? semantic.primary : semantic.textSecondary} />
              <Text
                style={{
                  fontFamily: ThemeTypography.fonts.displaySemiBold,
                  fontSize: 10.5,
                  color: t.active ? semantic.primary : semantic.textPrimary,
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Subtype Picker */}
      {(isPencilGroup || isPenGroup || isBrushGroup) && (
        <View style={{ gap: 5 }}>
          <Text style={[styles.secLbl, { color: semantic.textSecondary }]}>
            {isPencilGroup ? 'Pencil Type' : isPenGroup ? 'Pen Nib' : 'Brush Tip'}
          </Text>
          <View style={styles.subTypeRow}>
            {(isPencilGroup
              ? PENCIL_SUBTYPES
              : isPenGroup
              ? PEN_SUBTYPES
              : BRUSH_SUBTYPES
            ).map((sub) => {
              const active = stylusPrefs.tool === sub.id;
              return (
                <Pressable
                  key={sub.id}
                  onPress={() => updateStylusPreferences({ tool: sub.id })}
                  style={[
                    styles.subPill,
                    {
                      backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: ThemeTypography.fonts.displaySemiBold,
                      fontSize: 10.5,
                      color: active ? semantic.primary : semantic.textPrimary,
                    }}
                  >
                    {sub.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Stroke Sizes + Opacity */}
      <View style={{ gap: 6 }}>
        <Text style={[styles.secLbl, { color: semantic.textSecondary }]}>
          Stroke Size ({stylusPrefs.thickness}px) & Opacity ({Math.round(stylusPrefs.opacity * 100)}%)
        </Text>
        <View style={styles.sizeDotsRow}>
          {[2, 3, 5, 8, 12, 18].map((sz) => {
            const active = stylusPrefs.thickness === sz;
            return (
              <Pressable
                key={sz}
                onPress={() => updateStylusPreferences({ thickness: sz })}
                style={[
                  styles.sizeDotWrap,
                  active && { borderColor: semantic.primary, backgroundColor: semantic.taskPastel },
                ]}
              >
                <View
                  style={{
                    width: Math.min(18, sz + 2),
                    height: Math.min(18, sz + 2),
                    borderRadius: 9,
                    backgroundColor: semantic.textPrimary,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
        <View style={styles.subTypeRow}>
          {[0.35, 0.7, 1].map((op) => {
            const active = Math.abs(stylusPrefs.opacity - op) < 0.05;
            return (
              <Pressable
                key={op}
                onPress={() => updateStylusPreferences({ opacity: op })}
                style={[
                  styles.subPill,
                  {
                    backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                    borderColor: active ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 10.5, color: active ? '#FFFFFF' : semantic.textPrimary }}>
                  {Math.round(op * 100)}%
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Color Palette + HEX */}
      <View style={{ gap: 6 }}>
        <Text style={[styles.secLbl, { color: semantic.textSecondary }]}>Colour Palette</Text>
        <View style={styles.paletteGrid}>
          {PALETTE_COLORS.map((hex) => {
            const active = stylusPrefs.color.toUpperCase() === hex.toUpperCase();
            return (
              <Pressable
                key={hex}
                onPress={() => {
                  setHexDraft(hex);
                  updateStylusPreferences({ color: hex });
                }}
                style={[
                  styles.swatchOuter,
                  active && { borderColor: semantic.primary, borderWidth: 2 },
                ]}
              >
                <View
                  style={[
                    styles.swatchInner,
                    { backgroundColor: hex, borderColor: '#CBD5E1', borderWidth: 0.5 },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
        <View style={styles.hexRow}>
          <TextInput
            value={hexDraft}
            onChangeText={setHexDraft}
            placeholder="#635BDB"
            placeholderTextColor={semantic.textMuted}
            style={[
              styles.hexInput,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
            ]}
          />
          <Pressable
            onPress={() => {
              if (/^#[0-9A-Fa-f]{6}$/.test(hexDraft.trim())) {
                updateStylusPreferences({ color: hexDraft.trim() });
              }
            }}
            style={[styles.hexApply, { backgroundColor: semantic.primary }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>Set</Text>
          </Pressable>
        </View>
      </View>

      {/* Palm Rejection, Pressure, Smooth Stroke, Auto Shapes, Left-Handed */}
      <View style={[styles.togglesBox, { backgroundColor: semantic.surfaceSecondary }]}>
        {[
          { key: 'palmRejection' as const, label: 'Palm Rejection' },
          { key: 'stylusOnly' as const, label: 'Stylus-Only Mode' },
          { key: 'pressureSensitivity' as const, label: 'Pressure Response' },
          { key: 'smoothing' as const, label: 'Smooth Stroke' },
          { key: 'autoShapeRecognition' as const, label: 'Auto-Shape Snap' },
          { key: 'leftHanded' as const, label: 'Left-Handed Dock' },
        ].map((item) => (
          <View key={item.key} style={styles.toggleLine}>
            <Text style={[styles.toggleTxt, { color: semantic.textPrimary }]}>{item.label}</Text>
            <Switch
              value={stylusPrefs[item.key]}
              onValueChange={(v) => updateStylusPreferences({ [item.key]: v })}
              trackColor={{ false: semantic.border, true: semantic.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </View>

      {/* Lasso & Shapes */}
      <View style={styles.utilityRow}>
        <Pressable
          onPress={() => updateStylusPreferences({ tool: 'lasso' })}
          style={[
            styles.utilBtn,
            {
              backgroundColor:
                stylusPrefs.tool === 'lasso' ? semantic.taskPastel : semantic.surfaceSecondary,
              borderColor: stylusPrefs.tool === 'lasso' ? semantic.primary : semantic.border,
            },
          ]}
        >
          <Lasso size={14} color={semantic.primary} />
          <Text style={[styles.utilTxt, { color: semantic.textPrimary }]}>Lasso</Text>
        </Pressable>
        <Pressable
          onPress={() => updateStylusPreferences({ tool: 'shape' })}
          style={[
            styles.utilBtn,
            {
              backgroundColor:
                stylusPrefs.tool === 'shape' ? semantic.taskPastel : semantic.surfaceSecondary,
              borderColor: stylusPrefs.tool === 'shape' ? semantic.primary : semantic.border,
            },
          ]}
        >
          <Shapes size={14} color={semantic.secondary} />
          <Text style={[styles.utilTxt, { color: semantic.textPrimary }]}>Shapes</Text>
        </Pressable>
      </View>

      {stylusPrefs.tool === 'shape' && (
        <View style={styles.subTypeRow}>
          {SHAPE_KINDS.map((sk) => {
            const active = activeShapeKind === sk.id;
            return (
              <Pressable
                key={sk.id}
                onPress={() => setActiveShapeKind(sk.id)}
                style={[
                  styles.subPill,
                  {
                    backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                    borderColor: active ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 10.5, color: active ? '#FFFFFF' : semantic.textPrimary }}>
                  {sk.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Quick Insert Strip */}
      <Text style={[styles.secLbl, { color: semantic.textSecondary }]}>Insert into Note</Text>
      <View style={styles.insertGrid}>
        <Pressable
          onPress={() => {
            setChecklists((prev) => [
              ...prev,
              { id: generateUniqueId('chk'), text: 'New action item', completed: false },
            ]);
            setMode('checklist');
          }}
          style={[styles.insertTile, { backgroundColor: semantic.expensePastel }]}
        >
          <CheckSquare size={15} color={semantic.expenseAccent} />
          <Text style={[styles.insertLbl, { color: semantic.textPrimary }]}>Checklist</Text>
        </Pressable>

        <Pressable
          onPress={handleInsertImage}
          style={[styles.insertTile, { backgroundColor: semantic.eventPastel }]}
        >
          <ImageIcon size={15} color={semantic.secondary} />
          <Text style={[styles.insertLbl, { color: semantic.textPrimary }]}>Image</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            updateActivePage((p) => ({
              ...p,
              shapes: [
                ...p.shapes,
                {
                  id: generateUniqueId('stk_note'),
                  pageId: p.id,
                  layerId: p.activeLayerId,
                  kind: 'sticky',
                  x: 80,
                  y: 80,
                  width: 190,
                  height: 110,
                  strokeColor: '#F5B942',
                  fillColor: '#FEF3C7',
                  strokeWidth: 1.5,
                  opacity: 1,
                  label: 'Key Idea / Note',
                },
              ],
            }));
          }}
          style={[styles.insertTile, { backgroundColor: semantic.warningBg }]}
        >
          <StickyNote size={15} color={semantic.warningText} />
          <Text style={[styles.insertLbl, { color: semantic.textPrimary }]}>Sticky</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setTables((prev) => [
              ...prev,
              {
                id: generateUniqueId('tbl'),
                title: 'Quick Table',
                headers: ['Item', 'Owner', 'Status'],
                rows: [['Task 1', 'You', 'Pending']],
                alternatingRows: true,
                borders: true,
              },
            ]);
            setMode('table');
          }}
          style={[styles.insertTile, { backgroundColor: semantic.taskPastel }]}
        >
          <Table2 size={15} color={semantic.primary} />
          <Text style={[styles.insertLbl, { color: semantic.textPrimary }]}>Table</Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: semantic.background }]}
    >
      {/* Top Editor Header */}
      <View
        style={[
          styles.headerCard,
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={async () => {
              await handleManualSave();
              onClose();
            }}
            style={[styles.backBtn, { backgroundColor: semantic.surfaceSecondary }]}
          >
            <ArrowLeft size={16} color={semantic.textPrimary} />
            <Text style={[styles.backTxt, { color: semantic.textPrimary }]}>Notes</Text>
          </Pressable>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Untitled Note..."
            placeholderTextColor={semantic.textMuted}
            style={[styles.titleInput, { color: semantic.textPrimary }]}
          />

          <View style={styles.headerMetaGroup}>
            <Pressable
              onPress={() => setBookmarked((b) => !b)}
              style={[
                styles.smIconBtn,
                { backgroundColor: bookmarked ? semantic.warningBg : semantic.surfaceSecondary },
              ]}
            >
              <Star
                size={15}
                color={bookmarked ? semantic.noteAccent : semantic.textMuted}
                fill={bookmarked ? semantic.noteAccent : 'transparent'}
              />
            </Pressable>

            <Pressable
              onPress={handleUndo}
              disabled={undoStack.length === 0}
              style={[
                styles.smIconBtn,
                { backgroundColor: semantic.surfaceSecondary, opacity: undoStack.length ? 1 : 0.45 },
              ]}
            >
              <Undo2 size={15} color={semantic.textPrimary} />
            </Pressable>
            <Pressable
              onPress={handleRedo}
              disabled={redoStack.length === 0}
              style={[
                styles.smIconBtn,
                { backgroundColor: semantic.surfaceSecondary, opacity: redoStack.length ? 1 : 0.45 },
              ]}
            >
              <Redo2 size={15} color={semantic.textPrimary} />
            </Pressable>

            <View style={[styles.zoomPill, { backgroundColor: semantic.surfaceSecondary }]}>
              <Pressable onPress={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}>
                <Text style={[styles.zoomChar, { color: semantic.textPrimary }]}>−</Text>
              </Pressable>
              <Text style={[styles.zoomPct, { color: semantic.textPrimary }]}>
                {Math.round(zoom * 100)}%
              </Text>
              <Pressable onPress={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}>
                <Text style={[styles.zoomChar, { color: semantic.textPrimary }]}>+</Text>
              </Pressable>
            </View>

            <Text
              style={[
                styles.autosaveTxt,
                {
                  color:
                    saveState === 'error'
                      ? semantic.danger
                      : saveState === 'saving'
                      ? semantic.warningText
                      : semantic.success,
                },
              ]}
            >
              {saveState === 'saving' ? 'Saving...' : saveState === 'error' ? 'Save Failed' : 'Auto-saved'}
            </Text>

            <Pressable
              onPress={async () => {
                const revs = await getNoteRevisions(note.id);
                setRevisionsList(revs);
                setRevisionsOpen(true);
              }}
              style={[styles.smIconBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <History size={15} color={semantic.textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => setExportModalOpen(true)}
              style={[styles.smIconBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <Download size={15} color={semantic.primary} />
            </Pressable>

            <Pressable
              onPress={() => setFocusMode((f) => !f)}
              style={[styles.smIconBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              {focusMode ? (
                <Minimize2 size={15} color={semantic.primary} />
              ) : (
                <Maximize2 size={15} color={semantic.textPrimary} />
              )}
            </Pressable>

            {!panelOpen && (
              <Pressable
                onPress={() => setPanelOpen(true)}
                style={[styles.smIconBtn, { backgroundColor: semantic.taskPastel }]}
              >
                <PanelRightOpen size={15} color={semantic.primary} />
              </Pressable>
            )}

            {isNewDraft && onDiscardNew && (
              <Pressable
                onPress={onDiscardNew}
                style={[styles.discardBtn, { backgroundColor: semantic.dangerBg }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: semantic.danger }}>
                  Discard
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={async () => {
                await saveCustomNoteTemplate({
                  id: generateUniqueId('tpl_cust'),
                  name: title.trim() || 'Custom Template',
                  group: 'Custom',
                  description: `Saved from ${category} note`,
                  noteType: note.noteType || 'text',
                  paperStyle: activePage.paperStyle,
                  defaultCategory: category,
                  defaultContent: content,
                  defaultChecklists: checklists,
                  defaultTables: tables,
                });
                setSaveState('saved');
              }}
              style={[
                styles.tplSaveBtn,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <Bookmark size={13} color={semantic.primary} />
              <Text style={[styles.tplSaveTxt, { color: semantic.textPrimary }]}>Template</Text>
            </Pressable>

            <Pressable onPress={handleManualSave} style={{ borderRadius: 11, overflow: 'hidden' }}>
              <LinearGradient
                colors={['#F5B942', '#635BDB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtn}
              >
                <Check size={15} color="#FFFFFF" />
                <Text style={styles.saveBtnTxt}>Save Note</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* Mode Bar + Notebook & Category Pills */}
        {!focusMode && (
          <View style={styles.modeRow}>
            <View
              style={[
                styles.modeSegWrap,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              {(
                [
                  { id: 'type', label: 'Type', Icon: Type },
                  { id: 'write', label: 'Write', Icon: PenTool },
                  { id: 'draw', label: 'Draw', Icon: Shapes },
                  { id: 'paint', label: 'Paint', Icon: Paintbrush },
                  { id: 'checklist', label: 'Checklist', Icon: CheckSquare },
                  { id: 'table', label: 'Table', Icon: Table2 },
                ] as Array<{ id: EditorMode; label: string; Icon: any }>
              ).map((m) => {
                const active = mode === m.id;
                const IconComp = m.Icon;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      setMode(m.id);
                      if (m.id === 'paint' && !isBrushGroup) {
                        updateStylusPreferences({ tool: 'round_brush' });
                      } else if (m.id === 'write' && stylusPrefs.tool.startsWith('eraser')) {
                        updateStylusPreferences({ tool: 'hb_pencil' });
                      }
                    }}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: semantic.surface, borderColor: semantic.border },
                    ]}
                  >
                    <IconComp size={13} color={active ? semantic.primary : semantic.textMuted} />
                    <Text
                      style={{
                        fontFamily: ThemeTypography.fonts.displaySemiBold,
                        fontSize: 12,
                        color: active ? semantic.primary : semantic.textSecondary,
                      }}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metaPillsRow}>
              {NOTE_CATEGORIES.filter((c) => c.id !== 'All').slice(0, 7).map((cat) => {
                const active = category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategory(cat.id)}
                    style={[
                      styles.metaChip,
                      {
                        backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, color: active ? semantic.primary : semantic.textSecondary }}>
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
              {notebooks.map((nb) => {
                const active = notebookId === nb.id;
                return (
                  <Pressable
                    key={nb.id}
                    onPress={() => setNotebookId(active ? undefined : nb.id)}
                    style={[
                      styles.metaChip,
                      {
                        backgroundColor: active ? `${nb.coverColor}22` : semantic.surfaceSecondary,
                        borderColor: active ? nb.coverColor : semantic.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, color: active ? nb.coverColor : semantic.textSecondary }}>
                      {nb.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Main Workspace Area */}
      <View
        style={[
          styles.workspaceSplit,
          stylusPrefs.leftHanded && { flexDirection: 'row-reverse' },
        ]}
      >
        {/* Center Document + Canvas */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.centerScroll}>
          {/* Page & Paper Bar */}
          <View
            style={[
              styles.pageStrip,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
            ]}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pagesRow}>
              {pages.map((pg, idx) => {
                const active = pg.id === activePage.id;
                return (
                  <Pressable
                    key={pg.id}
                    onPress={() => setActivePageId(pg.id)}
                    style={[
                      styles.pageTab,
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
                      {pg.title || `Page ${idx + 1}`}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => {
                  const np = createBlankPage(activePage.paperStyle, `Page ${pages.length + 1}`);
                  setPages((prev) => [...prev, np]);
                  setActivePageId(np.id);
                }}
                style={[styles.addPgBtn, { backgroundColor: semantic.taskPastel }]}
              >
                <Plus size={13} color={semantic.primary} />
                <Text style={{ fontSize: 11.5, color: semantic.primary, fontWeight: '700' }}>
                  Page
                </Text>
              </Pressable>
            </ScrollView>

            <View style={styles.paperControls}>
              <Pressable
                onPress={() => setPaperMenuOpen((o) => !o)}
                style={[styles.ctrlSm, { backgroundColor: semantic.surfaceSecondary }]}
              >
                <FileText size={13} color={semantic.primary} />
                <Text style={{ fontSize: 11.5, color: semantic.textPrimary, textTransform: 'capitalize' }}>
                  Paper: {activePage.paperStyle.replace('_', ' ')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  updateActivePage((p) => ({
                    ...p,
                    orientation: p.orientation === 'portrait' ? 'landscape' : 'portrait',
                  }))
                }
                style={[styles.ctrlSm, { backgroundColor: semantic.surfaceSecondary }]}
              >
                <Text style={{ fontSize: 11.5, color: semantic.textPrimary, textTransform: 'capitalize' }}>
                  {activePage.orientation}
                </Text>
              </Pressable>
              {(mode === 'paint' || mode === 'draw') && (
                <Pressable
                  onPress={() => setLayersOpen((o) => !o)}
                  style={[styles.ctrlSm, { backgroundColor: semantic.taskPastel }]}
                >
                  <Layers size={13} color={semantic.primary} />
                  <Text style={{ fontSize: 11.5, color: semantic.primary, fontWeight: '700' }}>
                    Layers ({activePage.layers.length})
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {paperMenuOpen && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingVertical: 4 }}
            >
              {PAPER_STYLES.map((ps) => {
                const active = activePage.paperStyle === ps.id;
                return (
                  <Pressable
                    key={ps.id}
                    onPress={() => {
                      updateActivePage((p) => ({ ...p, paperStyle: ps.id }));
                      setPaperMenuOpen(false);
                    }}
                    style={[
                      styles.subPill,
                      {
                        backgroundColor: active ? semantic.primary : semantic.surface,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, color: active ? '#FFFFFF' : semantic.textPrimary }}>
                      {ps.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {layersOpen && (
            <View
              style={[
                styles.layersCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
              ]}
            >
              <View style={styles.layersHead}>
                <Text style={[styles.secLbl, { color: semantic.textPrimary }]}>Canvas Layers</Text>
                <Pressable
                  onPress={() => {
                    const nl: NoteLayer = {
                      id: generateUniqueId('lyr'),
                      name: `Layer ${activePage.layers.length + 1}`,
                      visible: true,
                      locked: false,
                      opacity: 1,
                    };
                    updateActivePage((p) => ({
                      ...p,
                      layers: [...p.layers, nl],
                      activeLayerId: nl.id,
                    }));
                  }}
                  style={[styles.addPgBtn, { backgroundColor: semantic.taskPastel }]}
                >
                  <Plus size={12} color={semantic.primary} />
                  <Text style={{ fontSize: 11, color: semantic.primary, fontWeight: '700' }}>Add Layer</Text>
                </Pressable>
              </View>
              {activePage.layers.map((lyr) => {
                const active = activePage.activeLayerId === lyr.id;
                return (
                  <Pressable
                    key={lyr.id}
                    onPress={() => updateActivePage((p) => ({ ...p, activeLayerId: lyr.id }))}
                    style={[
                      styles.layerRow,
                      {
                        backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: semantic.textPrimary }}>
                      {lyr.name}
                    </Text>
                    <Pressable
                      onPress={() =>
                        updateActivePage((p) => ({
                          ...p,
                          layers: p.layers.map((x) =>
                            x.id === lyr.id ? { ...x, visible: !x.visible } : x
                          ),
                        }))
                      }
                    >
                      {lyr.visible ? (
                        <Eye size={14} color={semantic.primary} />
                      ) : (
                        <EyeOff size={14} color={semantic.textMuted} />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        updateActivePage((p) => ({
                          ...p,
                          layers: p.layers.map((x) =>
                            x.id === lyr.id ? { ...x, locked: !x.locked } : x
                          ),
                        }))
                      }
                    >
                      {lyr.locked ? (
                        <Lock size={14} color={semantic.warningText} />
                      ) : (
                        <Unlock size={14} color={semantic.textMuted} />
                      )}
                    </Pressable>
                    {activePage.layers.length > 1 && (
                      <Pressable
                        onPress={() =>
                          updateActivePage((p) => ({
                            ...p,
                            layers: p.layers.filter((x) => x.id !== lyr.id),
                            activeLayerId: p.layers.find((x) => x.id !== lyr.id)?.id || p.activeLayerId,
                          }))
                        }
                      >
                        <Trash2 size={14} color={semantic.danger} />
                      </Pressable>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Mode-Specific Interactive Editors */}
          {(mode === 'write' || mode === 'draw' || mode === 'paint') && (
            <StylusCanvas
              page={activePage}
              prefs={stylusPrefs}
              activeShapeKind={activeShapeKind}
              zoom={zoom}
              onCommitStroke={(stk: NoteStroke) =>
                updateActivePage((p) => ({ ...p, strokes: [...p.strokes, stk] }))
              }
              onEraseStrokeIds={(sIds, shIds) =>
                updateActivePage((p) => ({
                  ...p,
                  strokes: p.strokes.filter((s) => !sIds.includes(s.id)),
                  shapes: p.shapes.filter((sh) => !shIds.includes(sh.id)),
                }))
              }
              onCommitShape={(sh: NoteShapeObject) =>
                updateActivePage((p) => ({ ...p, shapes: [...p.shapes, sh] }))
              }
              onTransformSelected={({ strokeIds, shapeIds, action, color }) => {
                updateActivePage((p) => {
                  if (action === 'delete') {
                    return {
                      ...p,
                      strokes: p.strokes.filter((s) => !strokeIds.includes(s.id)),
                      shapes: p.shapes.filter((sh) => !shapeIds.includes(sh.id)),
                    };
                  }
                  if (action === 'recolor' && color) {
                    return {
                      ...p,
                      strokes: p.strokes.map((s) =>
                        strokeIds.includes(s.id) ? { ...s, color } : s
                      ),
                      shapes: p.shapes.map((sh) =>
                        shapeIds.includes(sh.id) ? { ...sh, strokeColor: color } : sh
                      ),
                    };
                  }
                  if (action === 'duplicate') {
                    const dupS = p.strokes
                      .filter((s) => strokeIds.includes(s.id))
                      .map((s) => ({
                        ...s,
                        id: generateUniqueId('stk'),
                        points: s.points.map((pt) => ({ ...pt, x: pt.x + 22, y: pt.y + 22 })),
                      }));
                    const dupSh = p.shapes
                      .filter((sh) => shapeIds.includes(sh.id))
                      .map((sh) => ({
                        ...sh,
                        id: generateUniqueId('shp'),
                        x: sh.x + 22,
                        y: sh.y + 22,
                      }));
                    return {
                      ...p,
                      strokes: [...p.strokes, ...dupS],
                      shapes: [...p.shapes, ...dupSh],
                    };
                  }
                  return p;
                });
              }}
            />
          )}

          {mode === 'type' && (
            <View
              style={[
                styles.richEditorCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
              ]}
            >
              <View style={[styles.richToolbar, { borderBottomColor: semantic.divider }]}>
                <Pressable onPress={() => appendMarkdownSnippet('**Bold text**')} style={styles.rtBtn}>
                  <Bold size={14} color={semantic.textPrimary} />
                </Pressable>
                <Pressable onPress={() => appendMarkdownSnippet('_Italic text_')} style={styles.rtBtn}>
                  <Italic size={14} color={semantic.textPrimary} />
                </Pressable>
                <Pressable onPress={() => appendMarkdownSnippet('# Heading 1')} style={styles.rtBtn}>
                  <Text style={[styles.rtTxt, { color: semantic.textPrimary }]}>H1</Text>
                </Pressable>
                <Pressable onPress={() => appendMarkdownSnippet('## Heading 2')} style={styles.rtBtn}>
                  <Text style={[styles.rtTxt, { color: semantic.textPrimary }]}>H2</Text>
                </Pressable>
                <Pressable onPress={() => appendMarkdownSnippet('• Bullet item')} style={styles.rtBtn}>
                  <List size={14} color={semantic.textPrimary} />
                </Pressable>
                <Pressable onPress={() => appendMarkdownSnippet('> Quote highlight')} style={styles.rtBtn}>
                  <Text style={[styles.rtTxt, { color: semantic.textPrimary }]}>“”</Text>
                </Pressable>
                <Pressable onPress={() => appendMarkdownSnippet('---')} style={styles.rtBtn}>
                  <Text style={[styles.rtTxt, { color: semantic.textPrimary }]}>—</Text>
                </Pressable>
                <Pressable onPress={handleInsertImage} style={styles.rtBtn}>
                  <ImageIcon size={14} color={semantic.secondary} />
                </Pressable>
                {note.noteType === 'code' && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
                    {SUPPORTED_CODE_LANGUAGES.map((lang) => (
                      <Pressable
                        key={lang}
                        onPress={() => setCodeLanguage(lang)}
                        style={[
                          styles.langChip,
                          codeLanguage === lang && { backgroundColor: semantic.taskPastel },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '700',
                            color: codeLanguage === lang ? semantic.primary : semantic.textMuted,
                          }}
                        >
                          {lang}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </View>

              <TextInput
                value={content}
                onChangeText={setContent}
                multiline
                placeholder="Write notes, ideas, meeting points, or code..."
                placeholderTextColor={semantic.textMuted}
                style={[styles.richInput, { color: semantic.textPrimary }]}
              />

              {note.noteType === 'code' && !!content && (
                <CodeHighlightBlock code={content} language={codeLanguage} />
              )}

              <TextInput
                value={tagsText}
                onChangeText={setTagsText}
                placeholder="Tags: e.g. design, architecture, q4"
                placeholderTextColor={semantic.textMuted}
                style={[
                  styles.tagsInput,
                  {
                    backgroundColor: semantic.surfaceSecondary,
                    borderColor: semantic.border,
                    color: semantic.textPrimary,
                  },
                ]}
              />
            </View>
          )}

          {(mode === 'checklist' || (checklists.length > 0 && mode === 'type')) && (
            <ChecklistEditor
              items={checklists}
              onChange={(next) => {
                pushHistory();
                setChecklists(next);
              }}
              onConvertToTask={async (item, priority, dueDate) => {
                const t = await addTask({
                  title: item.text,
                  description: `Created from AgendaX Note: ${title}`,
                  category: category || 'General',
                  priority,
                  dueDate,
                });
                return t.id;
              }}
            />
          )}

          {(mode === 'table' || (tables.length > 0 && mode === 'type')) && (
            <TableEditor
              tables={tables}
              onChange={(next) => {
                pushHistory();
                setTables(next);
              }}
            />
          )}

          {attachments.length > 0 && (
            <View style={styles.attachGrid}>
              {attachments.map((att) => (
                <View
                  key={att.id}
                  style={[
                    styles.attachCard,
                    { backgroundColor: semantic.surface, borderColor: semantic.border },
                  ]}
                >
                  <Image source={{ uri: att.uri }} style={styles.attachImg} resizeMode="cover" />
                  <Pressable
                    onPress={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                    style={styles.removeAttach}
                  >
                    <Trash2 size={12} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Right / Left Docked Stylus Tools Panel */}
        {!focusMode && panelOpen && toolButtonBar}
      </View>

      {/* Bottom Recent Templates Bar */}
      {!focusMode && (
        <View
          style={[
            styles.bottomTplBar,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
          ]}
        >
          <Text style={[styles.tplBarHead, { color: semantic.textSecondary }]}>
            Templates:
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tplStrip}>
            {BUILTIN_NOTE_TEMPLATES.slice(0, 6).map((tpl) => (
              <Pressable
                key={tpl.id}
                onPress={() => {
                  pushHistory();
                  if (tpl.defaultContent) {
                    setContent((c) => (c ? `${c}\n\n${tpl.defaultContent}` : tpl.defaultContent));
                  }
                  if (tpl.defaultChecklists) {
                    setChecklists((c) => [...c, ...tpl.defaultChecklists!]);
                  }
                  if (tpl.defaultTables) {
                    setTables((t) => [...t, ...tpl.defaultTables!]);
                  }
                  updateActivePage((p) => ({ ...p, paperStyle: tpl.paperStyle }));
                }}
                style={[
                  styles.tplQuickPill,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: semantic.textPrimary }}>
                  {tpl.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Export Note Modal */}
      <ResponsiveModal
        visible={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Note Locally"
        subtitle="PDF flattens handwriting & tables for sharing; AgendaX JSON preserves editable strokes"
      >
        <View style={{ gap: 8 }}>
          {(
            [
              { id: 'pdf', label: 'PDF Document (Flattened visual + handwriting)' },
              { id: 'markdown', label: 'Markdown (.md)' },
              { id: 'html', label: 'HTML Document (.html)' },
              { id: 'txt', label: 'Plain Text (.txt)' },
              { id: 'agendax_json', label: 'AgendaX Backup JSON (Preserves editable strokes & layers)' },
            ] as Array<{ id: NoteExportFormat; label: string }>
          ).map((fmt) => (
            <Pressable
              key={fmt.id}
              onPress={async () => {
                await exportNoteDocuments([buildSnapshotNote()], fmt.id);
                setExportModalOpen(false);
              }}
              style={[
                styles.exportItem,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <Text style={{ fontWeight: '600', fontSize: 13, color: semantic.textPrimary }}>
                {fmt.label}
              </Text>
              <ChevronRight size={15} color={semantic.textMuted} />
            </Pressable>
          ))}
        </View>
      </ResponsiveModal>

      {/* Revisions Modal */}
      <ResponsiveModal
        visible={revisionsOpen}
        onClose={() => setRevisionsOpen(false)}
        title="Local Note Revision History"
        subtitle="Restore a previous saved checkpoint of this note"
      >
        <View style={{ gap: 8 }}>
          {revisionsList.length === 0 ? (
            <Text style={{ color: semantic.textMuted, fontSize: 12.5 }}>
              Click Save Note to create your first named revision snapshot.
            </Text>
          ) : (
            revisionsList.map((rev) => (
              <Pressable
                key={rev.id}
                onPress={() => {
                  try {
                    const parsed = JSON.parse(rev.snapshotJson);
                    pushHistory();
                    setTitle(parsed.title || title);
                    setContent(parsed.content ?? content);
                    if (Array.isArray(parsed.pages)) setPages(parsed.pages);
                    if (Array.isArray(parsed.checklists)) setChecklists(parsed.checklists);
                    if (Array.isArray(parsed.tables)) setTables(parsed.tables);
                    setRevisionsOpen(false);
                  } catch {}
                }}
                style={[
                  styles.exportItem,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', fontSize: 13, color: semantic.textPrimary }}>
                    {rev.title}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: semantic.textMuted }} numberOfLines={1}>
                    {new Date(rev.savedAt).toLocaleString()} • {rev.contentPreview || 'Canvas snapshot'}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: semantic.primary, fontWeight: '700' }}>
                  Restore
                </Text>
              </Pressable>
            ))
          )}
        </View>
      </ResponsiveModal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, padding: 14, gap: 10 },
  headerCard: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 10 },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 9,
  },
  backTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12.5 },
  titleInput: {
    flex: 1,
    minWidth: 160,
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 17,
    paddingVertical: 2,
  },
  headerMetaGroup: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  smIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 32,
    paddingHorizontal: 9,
    borderRadius: 9,
  },
  zoomChar: { fontSize: 15, fontWeight: '700', paddingHorizontal: 2 },
  zoomPct: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5 },
  autosaveTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5, paddingHorizontal: 4 },
  discardBtn: { height: 32, paddingHorizontal: 10, borderRadius: 9, justifyContent: 'center' },
  tplSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  tplSaveTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 10,
  },
  saveBtnTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5, color: '#FFFFFF' },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  modeSegWrap: {
    flexDirection: 'row',
    borderRadius: 11,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  metaPillsRow: { gap: 6 },
  metaChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  workspaceSplit: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 0 },
  centerScroll: { gap: 12, paddingBottom: 20 },
  pageStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
  },
  pagesRow: { gap: 6, alignItems: 'center' },
  pageTab: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  addPgBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  paperControls: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  ctrlSm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  layersCard: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 8 },
  layersHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  richEditorCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  richToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexWrap: 'wrap',
  },
  rtBtn: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7 },
  rtTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5 },
  langChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  richInput: {
    minHeight: 240,
    textAlignVertical: 'top',
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 23,
  },
  tagsInput: {
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
  },
  attachGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  attachCard: { width: 120, height: 90, borderRadius: 10, borderWidth: 1, overflow: 'hidden', position: 'relative' },
  attachImg: { width: '100%', height: '100%' },
  removeAttach: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(239, 101, 117, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stylusPanel: {
    width: 265,
    maxWidth: 265,
    borderRadius: 16,
    borderWidth: 1,
  },
  stylusPanelContent: { padding: 13, gap: 12 },
  panelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  panelTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14.5 },
  panelSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11 },
  toolGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  toolTile: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  secLbl: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11.5 },
  subTypeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  subPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, borderWidth: 1 },
  sizeDotsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  sizeDotWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatchOuter: { width: 26, height: 26, borderRadius: 13, padding: 2, alignItems: 'center', justifyContent: 'center' },
  swatchInner: { width: '100%', height: '100%', borderRadius: 11 },
  hexRow: { flexDirection: 'row', gap: 6 },
  hexInput: { flex: 1, height: 32, borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, fontSize: 12 },
  hexApply: { height: 32, paddingHorizontal: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  togglesBox: { borderRadius: 11, padding: 9, gap: 6 },
  toggleLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleTxt: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 11.5 },
  utilityRow: { flexDirection: 'row', gap: 6 },
  utilBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
  },
  utilTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  insertGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  insertTile: {
    width: '48%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 10,
  },
  insertLbl: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5 },
  bottomTplBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tplBarHead: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12 },
  tplStrip: { gap: 7 },
  tplQuickPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  exportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
    gap: 10,
  },
});
