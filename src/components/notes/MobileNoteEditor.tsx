import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Check,
  CheckSquare,
  Download,
  Image as ImageIcon,
  Italic,
  List,
  Plus,
  Redo2,
  Star,
  Table2,
  Trash2,
  Undo2,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { NoteChecklistItem, NoteTableData, NotebookItem } from '../../types/note';
import { NoteItem } from '../../types';
import { ThemeTypography } from '../../theme';
import { NOTE_CATEGORIES, hasHandwrittenOrDrawingContent } from '../../services/noteService';
import { exportNoteDocuments } from '../../services/noteExportService';
import { registerBackupFlushHook } from '../../services/backup/databaseSnapshot.service';
import { generateUniqueId } from '../../utils';
import { StylusCanvas } from './StylusCanvas';
import { ChecklistEditor } from './ChecklistEditor';
import { TableEditor } from './TableEditor';
import { CodeHighlightBlock } from './CodeHighlightBlock';

interface MobileNoteEditorProps {
  note: NoteItem;
  notebooks: NotebookItem[];
  onClose: () => void;
}

export const MobileNoteEditor: React.FC<MobileNoteEditorProps> = ({
  note,
  notebooks,
  onClose,
}) => {
  const { semantic } = useTheme();
  const { stylusPrefs, updateNote, addTask } = useWorkspace();

  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState(note.category || 'General');
  const [notebookId, setNotebookId] = useState<string | undefined>(note.notebookId);
  const [bookmarked, setBookmarked] = useState(Boolean(note.bookmarked));
  const [tagsText, setTagsText] = useState((note.tags || []).join(', '));
  const [checklists, setChecklists] = useState<NoteChecklistItem[]>(note.checklists || []);
  const [tables, setTables] = useState<NoteTableData[]>(note.tables || []);
  const [attachments, setAttachments] = useState(note.attachments || []);
  const [previewZoom, setPreviewZoom] = useState(1);

  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  // Strictly preserve all existing tablet handwriting/drawings untouched
  const hasDrawing = hasHandwrittenOrDrawingContent(note);

  const buildSnapshot = (): NoteItem => ({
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
    pages: note.pages,
    checklists,
    tables,
    attachments,
    updatedAt: new Date().toISOString(),
  });

  const firstRunRef = useRef(true);
  const latestFlushRef = useRef<() => Promise<void>>(async () => {});
  latestFlushRef.current = async () => {
    const ok = await updateNote(buildSnapshot());
    setSaveStatus(ok ? 'saved' : 'error');
  };

  useEffect(() => {
    return registerBackupFlushHook(() => latestFlushRef.current());
  }, []);

  useEffect(() => {
    if (firstRunRef.current) {
      firstRunRef.current = false;
      return;
    }
    setSaveStatus('saving');
    const timer = setTimeout(async () => {
      const ok = await updateNote(buildSnapshot());
      setSaveStatus(ok ? 'saved' : 'error');
    }, 850);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, category, notebookId, bookmarked, tagsText, checklists, tables, attachments]);

  const applySnippet = (snippet: string) => {
    setUndoStack((u) => [...u.slice(-15), content]);
    setRedoStack([]);
    setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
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
            name: asset.fileName || 'Photo',
            uri: asset.uri,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {}
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.root, { backgroundColor: semantic.background }]}
    >
      {/* Mobile Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: semantic.surface, borderBottomColor: semantic.border },
        ]}
      >
        <Pressable
          onPress={async () => {
            await updateNote(buildSnapshot());
            onClose();
          }}
          style={styles.iconTouch}
          accessibilityLabel="Back to Notes"
        >
          <ArrowLeft size={20} color={semantic.textPrimary} />
        </Pressable>

        <View style={{ flex: 1, minWidth: 0 }}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Note title..."
            placeholderTextColor={semantic.textMuted}
            style={[styles.titleInput, { color: semantic.textPrimary }]}
          />
          <Text
            style={{
              fontFamily: ThemeTypography.fonts.bodyRegular,
              fontSize: 11,
              color: saveStatus === 'saving' ? semantic.warningText : semantic.success,
            }}
          >
            {saveStatus === 'saving' ? 'Saving...' : 'Saved locally'}
          </Text>
        </View>

        <Pressable
          onPress={() => setBookmarked((b) => !b)}
          style={styles.iconTouch}
        >
          <Star
            size={18}
            color={bookmarked ? semantic.noteAccent : semantic.textMuted}
            fill={bookmarked ? semantic.noteAccent : 'transparent'}
          />
        </Pressable>

        <Pressable
          onPress={() => exportNoteDocuments([buildSnapshot()], 'pdf')}
          style={styles.iconTouch}
        >
          <Download size={18} color={semantic.primary} />
        </Pressable>

        <Pressable
          onPress={async () => {
            await updateNote(buildSnapshot());
            onClose();
          }}
          style={[styles.savePill, { backgroundColor: semantic.primary }]}
        >
          <Check size={15} color="#FFFFFF" />
          <Text style={styles.saveTxt}>Save</Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollBody}
        keyboardShouldPersistTaps="handled"
      >
        {/* Category & Notebook Selectors */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {NOTE_CATEGORIES.filter((c) => c.id !== 'All').map((cat) => {
            const active = category === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategory(cat.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? semantic.taskPastel : semantic.surface,
                    borderColor: active ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, color: active ? semantic.primary : semantic.textSecondary }}>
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
                  styles.chip,
                  {
                    backgroundColor: active ? `${nb.coverColor}22` : semantic.surface,
                    borderColor: active ? nb.coverColor : semantic.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, color: active ? nb.coverColor : semantic.textSecondary }}>
                  {nb.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Tablet Handwritten Compatibility Banner & Read-Only Zoomable Preview */}
        {hasDrawing && note.pages?.[0] && (
          <View
            style={[
              styles.tabletNotice,
              { backgroundColor: semantic.warningBg, borderColor: `${semantic.warning}50` },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={16} color={semantic.warningText} />
              <Text style={[styles.noticeText, { color: semantic.warningText }]}>
                Open this note on a tablet to edit handwritten content and drawings.
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Pressable
                onPress={() => setPreviewZoom((z) => (z > 1 ? 1 : 1.35))}
                style={[styles.zoomBtn, { backgroundColor: semantic.surface }]}
              >
                <Text style={{ fontSize: 11.5, color: semantic.primary, fontWeight: '700' }}>
                  {previewZoom > 1 ? 'Reset Zoom' : 'Zoom Drawing'}
                </Text>
              </Pressable>
            </View>
            <StylusCanvas
              page={note.pages[0]}
              prefs={stylusPrefs}
              zoom={previewZoom}
              readOnly
              onCommitStroke={() => {}}
              onEraseStrokeIds={() => {}}
              onCommitShape={() => {}}
              onTransformSelected={() => {}}
            />
          </View>
        )}

        {/* Typed Rich-Text Body */}
        <View
          style={[
            styles.editorBox,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
          ]}
        >
          <TextInput
            value={content}
            onChangeText={(val) => {
              setUndoStack((u) => [...u.slice(-15), content]);
              setContent(val);
            }}
            multiline
            placeholder="Start typing your note..."
            placeholderTextColor={semantic.textMuted}
            style={[styles.bodyInput, { color: semantic.textPrimary }]}
          />
          {note.noteType === 'code' && !!content && (
            <CodeHighlightBlock code={content} language={note.codeLanguage || 'typescript'} />
          )}
        </View>

        {checklists.length > 0 && (
          <ChecklistEditor
            items={checklists}
            onChange={setChecklists}
            onConvertToTask={async (item, priority, dueDate) => {
              const t = await addTask({
                title: item.text,
                description: `From Note: ${title}`,
                category: category || 'General',
                priority,
                dueDate,
              });
              return t.id;
            }}
          />
        )}

        {tables.length > 0 && <TableEditor tables={tables} onChange={setTables} />}

        {attachments.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {attachments.map((att) => (
              <View key={att.id} style={styles.attThumbWrap}>
                <Image source={{ uri: att.uri }} style={styles.attThumb} resizeMode="cover" />
                <Pressable
                  onPress={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                  style={styles.attDel}
                >
                  <Trash2 size={12} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <TextInput
          value={tagsText}
          onChangeText={setTagsText}
          placeholder="Tags (comma separated)..."
          placeholderTextColor={semantic.textMuted}
          style={[
            styles.tagsField,
            { backgroundColor: semantic.surface, borderColor: semantic.border, color: semantic.textPrimary },
          ]}
        />
      </ScrollView>

      {/* Mobile Compact Formatting Toolbar Above Keyboard */}
      <View
        style={[
          styles.kbToolbar,
          { backgroundColor: semantic.surface, borderTopColor: semantic.border },
        ]}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.kbRow}>
          <Pressable
            onPress={() => {
              if (undoStack.length === 0) return;
              const prev = undoStack[undoStack.length - 1];
              setRedoStack((r) => [...r, content]);
              setUndoStack((u) => u.slice(0, -1));
              setContent(prev);
            }}
            style={styles.kbBtn}
          >
            <Undo2 size={17} color={semantic.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => {
              if (redoStack.length === 0) return;
              const nxt = redoStack[redoStack.length - 1];
              setUndoStack((u) => [...u, content]);
              setRedoStack((r) => r.slice(0, -1));
              setContent(nxt);
            }}
            style={styles.kbBtn}
          >
            <Redo2 size={17} color={semantic.textPrimary} />
          </Pressable>
          <Pressable onPress={() => applySnippet('**Bold**')} style={styles.kbBtn}>
            <Bold size={17} color={semantic.textPrimary} />
          </Pressable>
          <Pressable onPress={() => applySnippet('_Italic_')} style={styles.kbBtn}>
            <Italic size={17} color={semantic.textPrimary} />
          </Pressable>
          <Pressable onPress={() => applySnippet('# Heading')} style={styles.kbBtn}>
            <Text style={{ fontWeight: '700', color: semantic.textPrimary }}>H1</Text>
          </Pressable>
          <Pressable onPress={() => applySnippet('• Item')} style={styles.kbBtn}>
            <List size={17} color={semantic.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() =>
              setChecklists((p) => [
                ...p,
                { id: generateUniqueId('chk'), text: 'New task item', completed: false },
              ])
            }
            style={styles.kbBtn}
          >
            <CheckSquare size={17} color={semantic.expenseAccent} />
          </Pressable>
          <Pressable
            onPress={() =>
              setTables((t) => [
                ...t,
                {
                  id: generateUniqueId('tbl'),
                  title: 'Mobile Table',
                  headers: ['Column A', 'Column B'],
                  rows: [['Row 1', 'Value']],
                  alternatingRows: true,
                  borders: true,
                },
              ])
            }
            style={styles.kbBtn}
          >
            <Table2 size={17} color={semantic.primary} />
          </Pressable>
          <Pressable onPress={handleInsertImage} style={styles.kbBtn}>
            <ImageIcon size={17} color={semantic.secondary} />
          </Pressable>
          <Pressable onPress={() => applySnippet('`code`')} style={styles.kbBtn}>
            <Plus size={14} color={semantic.textSecondary} />
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  iconTouch: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleInput: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 17,
    paddingVertical: 0,
  },
  savePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  saveTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5, color: '#FFFFFF' },
  scrollBody: { padding: 14, gap: 12, paddingBottom: 24 },
  chipsRow: { gap: 7 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 9, borderWidth: 1 },
  tabletNotice: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  noticeText: { flex: 1, fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  zoomBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  editorBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  bodyInput: {
    minHeight: 200,
    textAlignVertical: 'top',
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 16,
    lineHeight: 24,
  },
  tagsField: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  attThumbWrap: { width: 96, height: 76, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  attThumb: { width: '100%', height: '100%' },
  attDel: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(239,101,117,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kbToolbar: { borderTopWidth: 1, paddingVertical: 6, paddingHorizontal: 8 },
  kbRow: { gap: 6, alignItems: 'center' },
  kbBtn: {
    width: 44,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
