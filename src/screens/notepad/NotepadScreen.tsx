import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDownUp,
  BookOpen,
  ChevronRight,
  Eraser,
  FileText,
  Filter,
  Highlighter,
  LayoutGrid,
  List,
  Pencil,
  Pin,
  Plus,
  Search,
  Star,
  Table2,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import {
  NOTE_CATEGORIES,
  NOTE_COLORS,
  NoteService,
  createBlankPage,
} from '../../services/noteService';
import {
  CustomNoteCategory,
  NoteTemplateItem,
  NoteType,
  NotebookItem,
} from '../../types/note';
import { NoteItem } from '../../types';
import { exportNoteDocuments } from '../../services/noteExportService';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { generateUniqueId } from '../../utils';
import { PageLockGuard } from '../../components/security/PageLockGuard';
import { SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage } from '../../components/animations';
import { AnimatedEntrance } from '../../components/planora/AnimatedEntrance';
import { EmptyState } from '../../components/dashboard/EmptyState';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';
import { ResponsiveModal } from '../../components/ui/ResponsiveModal';
import { NoteCard } from '../../components/notes/NoteCard';
import { NewNotePickerModal } from '../../components/notes/NewNotePickerModal';
import { TabletNoteEditor } from '../../components/notes/TabletNoteEditor';
import { MobileNoteEditor } from '../../components/notes/MobileNoteEditor';

type ViewFilterType =
  | 'all'
  | 'recent'
  | 'pinned'
  | 'bookmarked'
  | 'archived'
  | 'handwritten'
  | 'text'
  | 'checklist'
  | 'drawing'
  | 'table';

type SortKey = 'updated' | 'created' | 'title' | 'type';

const PALETTE_DOTS = ['#635BDB', '#4379DE', '#27BF91', '#F5B942', '#EF6575', '#F97316'];

export const NotepadScreen: React.FC = () => {
  const { semantic, isDark } = useTheme();
  const layout = useResponsiveLayout();
  const {
    notes,
    notebooks,
    customNoteCategories,
    customNoteTemplates,
    stylusPrefs,
    addNote,
    deleteNote,
    togglePinNote,
    toggleBookmarkNote,
    archiveNote,
    duplicateNote,
    saveNotebook,
    saveCustomNoteCategory,
    updateStylusPreferences,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedNotebookId, setSelectedNotebookId] = useState<string>('All');
  const [viewFilter, setViewFilter] = useState<ViewFilterType>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [quickPenToolsOpen, setQuickPenToolsOpen] = useState(true);
  const [newPickerOpen, setNewPickerOpen] = useState(false);

  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [activeNoteIsNew, setActiveNoteIsNew] = useState(false);

  const [nbModalOpen, setNbModalOpen] = useState(false);
  const [newNbName, setNewNbName] = useState('');
  const [newNbColor, setNewNbColor] = useState('#635BDB');

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#635BDB');

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    icon?: any;
    iconColor?: string;
    buttons: AlertButton[];
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const stats = useMemo(() => NoteService.getStats(notes), [notes]);

  const allCategories = useMemo(() => {
    const baseIds = new Set(NOTE_CATEGORIES.map((c) => c.id.toLowerCase()));
    const extras = customNoteCategories.filter((c) => !baseIds.has(c.id.toLowerCase()));
    return [...NOTE_CATEGORIES, ...extras];
  }, [customNoteCategories]);

  const pinnedNotes = useMemo(
    () => notes.filter((n) => n.pinned && !n.archived),
    [notes]
  );

  const bookmarkedNotes = useMemo(
    () => notes.filter((n) => n.bookmarked && !n.archived),
    [notes]
  );

  const displayedNotes = useMemo(
    () =>
      NoteService.filterNotes(notes, searchQuery, selectedCategory, {
        notebookId: selectedNotebookId,
        viewFilter,
        sortBy,
      }),
    [notes, searchQuery, selectedCategory, selectedNotebookId, viewFilter, sortBy]
  );

  const notebookMap = useMemo(
    () => new Map(notebooks.map((nb) => [nb.id, nb])),
    [notebooks]
  );

  const openNoteEditor = (note: NoteItem, isNew = false) => {
    setActiveNoteId(note.id);
    setActiveNoteIsNew(isNew);
  };

  const handleCreateByType = async (noteType: NoteType) => {
    const paperStyle =
      noteType === 'journal'
        ? 'cream'
        : noteType === 'handwritten' || noteType === 'meeting'
          ? 'ruled'
          : noteType === 'drawing' || noteType === 'painting'
            ? 'blank'
            : 'ruled';
    const created = await addNote({
      title:
        noteType === 'checklist'
          ? 'New Checklist'
          : noteType === 'table'
            ? 'New Table Note'
            : noteType === 'handwritten'
              ? 'Handwritten Page'
              : noteType === 'drawing'
                ? 'Untitled Sketch'
                : noteType === 'painting'
                  ? 'Painting Canvas'
                  : noteType === 'meeting'
                    ? 'Meeting Notes'
                    : noteType === 'journal'
                      ? 'Daily Journal'
                      : noteType === 'code'
                        ? 'Code Snippet'
                        : 'Untitled Note',
      content: '',
      category:
        noteType === 'checklist'
          ? 'Checklist'
          : noteType === 'code'
            ? 'Code'
            : noteType === 'drawing' || noteType === 'painting' || noteType === 'handwritten'
              ? 'Sketches'
              : selectedCategory !== 'All'
                ? selectedCategory
                : 'General',
      notebookId: selectedNotebookId !== 'All' ? selectedNotebookId : notebooks[0]?.id,
      noteType,
      pages: [createBlankPage(paperStyle, 'Page 1')],
      checklists:
        noteType === 'checklist'
          ? [{ id: generateUniqueId('chk'), text: 'First item', completed: false }]
          : undefined,
      tables:
        noteType === 'table'
          ? [
            {
              id: generateUniqueId('tbl'),
              title: 'New Table',
              headers: ['Item', 'Category', 'Status'],
              rows: [['Row 1', 'General', 'Planned']],
              alternatingRows: true,
              borders: true,
            },
          ]
          : undefined,
    });
    openNoteEditor(created, true);
  };

  const handleCreateFromTemplate = async (tpl: NoteTemplateItem) => {
    const created = await addNote({
      title: tpl.name,
      content: tpl.defaultContent,
      category: tpl.defaultCategory,
      notebookId: selectedNotebookId !== 'All' ? selectedNotebookId : notebooks[0]?.id,
      noteType: tpl.noteType,
      pages: [createBlankPage(tpl.paperStyle, 'Page 1')],
      checklists: tpl.defaultChecklists?.map((c) => ({ ...c, id: generateUniqueId('chk') })),
      tables: tpl.defaultTables?.map((t) => ({ ...t, id: generateUniqueId('tbl') })),
    });
    openNoteEditor(created, true);
  };

  const confirmDelete = (note: NoteItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Note',
      message: `Remove "${note.title}" permanently from local SQLite storage?`,
      icon: 'trash-outline',
      iconColor: semantic.danger,
      buttons: [
        {
          text: 'Delete',
          style: 'destructive',
          icon: 'trash',
          onPress: () => deleteNote(note.id),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const activeEditingNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null;

  // Dedicated Editor View (Tablet Full Studio vs Mobile Typing-Only Editor)
  if (activeEditingNote) {
    return (
      <View style={[styles.root, { backgroundColor: semantic.background }]}>
        <PageLockGuard pageId="Notepad" pageTitle="Notes">
          {layout.isMobile ? (
            <MobileNoteEditor
              note={activeEditingNote}
              notebooks={notebooks}
              onClose={() => {
                setActiveNoteId(null);
                setActiveNoteIsNew(false);
              }}
            />
          ) : (
            <TabletNoteEditor
              note={activeEditingNote}
              notebooks={notebooks}
              isNewDraft={activeNoteIsNew}
              onDiscardNew={async () => {
                await deleteNote(activeEditingNote.id);
                setActiveNoteId(null);
                setActiveNoteIsNew(false);
              }}
              onClose={() => {
                setActiveNoteId(null);
                setActiveNoteIsNew(false);
              }}
            />
          )}
        </PageLockGuard>
      </View>
    );
  }

  const showTabletPenCard = !layout.isMobile && layout.tier !== 'tablet-portrait' && quickPenToolsOpen;
  const gridCols =
    viewMode === 'list'
      ? 1
      : layout.tier === 'desktop'
        ? 3
        : !layout.isMobile
          ? 2
          : layout.tier === 'large-mobile'
            ? 2
            : 1;

  return (
    <AnimatedPage pageKey="Notepad" style={[styles.root, { backgroundColor: semantic.background }]}>
      <PageLockGuard pageId="Notepad" pageTitle="Notes & Ideas">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: layout.isMobile ? 14 : 24,
              paddingBottom: layout.isMobile ? 96 : 44,
            },
          ]}
        >
          <View style={styles.stage}>
            {/* 1. Header Row */}
            <AnimatedEntrance delay={0} offsetY={10}>
              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconBox,
                      { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}25` },
                    ]}
                  >
                    <FileText size={20} color={semantic.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.pageTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                      Notes & Ideas
                    </Text>
                    <Text style={[styles.pageSub, { color: semantic.textSecondary }]} numberOfLines={1}>
                      {stats.total} local notes • {stats.pinnedCount} pinned • {stats.bookmarkedCount} bookmarked
                    </Text>
                  </View>
                </View>

                <View style={styles.headerActions}>
                  <SegmentedControl
                    moduleKey="notes"
                    options={[
                      {
                        id: 'grid',
                        label: 'Grid',
                        icon: (
                          <LayoutGrid
                            size={13}
                            color={viewMode === 'grid' ? '#FFFFFF' : semantic.textSecondary}
                          />
                        ),
                      },
                      {
                        id: 'list',
                        label: 'List',
                        icon: (
                          <List
                            size={13}
                            color={viewMode === 'list' ? '#FFFFFF' : semantic.textSecondary}
                          />
                        ),
                      },
                    ]}
                    value={viewMode}
                    onChange={(v) => setViewMode(v as 'grid' | 'list')}
                  />

                  <Pressable
                    onPress={() => {
                      setSortMenuOpen(false);
                      setFilterMenuOpen((o) => !o);
                    }}
                    style={[
                      styles.actionChip,
                      {
                        backgroundColor:
                          viewFilter !== 'all' ? semantic.taskPastel : semantic.surface,
                        borderColor: viewFilter !== 'all' ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Filter size={13} color={semantic.primary} />
                    <Text style={[styles.actionChipTxt, { color: semantic.textPrimary }]}>
                      {viewFilter === 'all' ? 'Filter' : viewFilter}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setFilterMenuOpen(false);
                      setSortMenuOpen((o) => !o);
                    }}
                    style={[
                      styles.actionChip,
                      { backgroundColor: semantic.surface, borderColor: semantic.border },
                    ]}
                  >
                    <ArrowDownUp size={13} color={semantic.textSecondary} />
                    <Text style={[styles.actionChipTxt, { color: semantic.textPrimary }]}>Sort</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setViewFilter((f) => (f === 'pinned' ? 'all' : 'pinned'))}
                    style={[
                      styles.actionChip,
                      {
                        backgroundColor:
                          viewFilter === 'pinned' ? semantic.warningBg : semantic.surface,
                        borderColor: viewFilter === 'pinned' ? semantic.warning : semantic.border,
                      },
                    ]}
                  >
                    <Pin size={13} color={semantic.noteAccent} />
                    <Text style={[styles.actionChipTxt, { color: semantic.textPrimary }]}>
                      Pinned ({stats.pinnedCount})
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setNewPickerOpen(true)}
                    style={{ borderRadius: 12, overflow: 'hidden' }}
                  >
                    <LinearGradient
                      colors={['#F5B942', '#635BDB']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.newNoteBtn}
                    >
                      <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
                      <Text style={styles.newNoteTxt}>New Note</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </View>
            </AnimatedEntrance>

            {/* Filter & Sort Dropdown Strips */}
            {filterMenuOpen && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.dropStrip,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                {(
                  [
                    { id: 'all', label: 'All Notes' },
                    { id: 'recent', label: 'Recently Edited' },
                    { id: 'pinned', label: 'Pinned' },
                    { id: 'bookmarked', label: 'Bookmarked' },
                    { id: 'text', label: 'Text Notes' },
                    { id: 'checklist', label: 'Checklists' },
                    { id: 'table', label: 'Tables' },
                    { id: 'handwritten', label: 'Handwritten' },
                    { id: 'drawing', label: 'Drawings' },
                    { id: 'archived', label: 'Archived' },
                  ] as Array<{ id: ViewFilterType; label: string }>
                ).map((f) => {
                  const active = viewFilter === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => {
                        setViewFilter(f.id);
                        setFilterMenuOpen(false);
                      }}
                      style={[
                        styles.stripPill,
                        {
                          backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active ? '#FFFFFF' : semantic.textPrimary,
                        }}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {sortMenuOpen && (
              <View
                style={[
                  styles.dropStrip,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                {(
                  [
                    { id: 'updated', label: 'Last Modified' },
                    { id: 'created', label: 'Creation Date' },
                    { id: 'title', label: 'Title A–Z' },
                    { id: 'type', label: 'Note Type' },
                  ] as Array<{ id: SortKey; label: string }>
                ).map((s) => {
                  const active = sortBy === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => {
                        setSortBy(s.id);
                        setSortMenuOpen(false);
                      }}
                      style={[
                        styles.stripPill,
                        {
                          backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active ? '#FFFFFF' : semantic.textPrimary,
                        }}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* 2. Search Bar + Category Pills */}
            <View
              style={[
                styles.searchCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
                !isDark && ThemeShadows.sm,
              ]}
            >
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <Search size={15} color={semantic.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search notes by title, content, tags, notebook, date..."
                  placeholderTextColor={semantic.textMuted}
                  style={[styles.searchInput, { color: semantic.textPrimary }]}
                />
                {!!searchQuery && (
                  <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                    <X size={14} color={semantic.textMuted} />
                  </Pressable>
                )}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
                {allCategories.map((cat) => {
                  const active = selectedCategory.toLowerCase() === cat.id.toLowerCase();
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active ? `${cat.color}20` : semantic.surfaceSecondary,
                          borderColor: active ? cat.color : semantic.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.catChipTxt,
                          { color: active ? cat.color : semantic.textPrimary },
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => setCatModalOpen(true)}
                  style={[
                    styles.catChip,
                    { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                  ]}
                >
                  <Text style={[styles.catChipTxt, { color: semantic.primary }]}>+ Category</Text>
                </Pressable>
              </ScrollView>
            </View>

            {/* 3. Visual Notebooks Shelf */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.notebooksRow}>
              <Pressable
                onPress={() => setSelectedNotebookId('All')}
                style={[
                  styles.nbCard,
                  {
                    backgroundColor: semantic.surface,
                    borderColor: selectedNotebookId === 'All' ? semantic.primary : semantic.border,
                    borderWidth: selectedNotebookId === 'All' ? 1.5 : 1,
                  },
                ]}
              >
                <View style={[styles.nbCover, { backgroundColor: semantic.primary }]}>
                  <BookOpen size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.nbTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                    All Notebooks
                  </Text>
                  <Text style={[styles.nbSub, { color: semantic.textMuted }]}>
                    {stats.total} pages
                  </Text>
                </View>
              </Pressable>

              {notebooks.map((nb) => {
                const active = selectedNotebookId === nb.id;
                const count = notes.filter((n) => n.notebookId === nb.id && !n.archived).length;
                return (
                  <Pressable
                    key={nb.id}
                    onPress={() => setSelectedNotebookId(active ? 'All' : nb.id)}
                    style={[
                      styles.nbCard,
                      {
                        backgroundColor: semantic.surface,
                        borderColor: active ? nb.coverColor : semantic.border,
                        borderWidth: active ? 1.5 : 1,
                      },
                    ]}
                  >
                    <View style={[styles.nbCover, { backgroundColor: nb.coverColor }]}>
                      <BookOpen size={15} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.nbTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                        {nb.name}
                      </Text>
                      <Text style={[styles.nbSub, { color: semantic.textMuted }]}>
                        {count} notes
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => setNbModalOpen(true)}
                style={[
                  styles.nbAddCard,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
              >
                <Plus size={15} color={semantic.primary} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: semantic.primary }}>
                  New Notebook
                </Text>
              </Pressable>
            </ScrollView>

            {/* 4. Pinned & Bookmarked Dedicated Sections */}
            {pinnedNotes.length > 0 && viewFilter === 'all' && !searchQuery && (
              <View
                style={[
                  styles.pinnedSection,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                  !isDark && ThemeShadows.sm,
                ]}
              >
                <View style={styles.secHead}>
                  <View style={styles.secTitleRow}>
                    <Pin size={14} color={semantic.noteAccent} />
                    <Text style={[styles.secTitle, { color: semantic.textPrimary }]}>
                      Pinned Notes ({pinnedNotes.length})
                    </Text>
                  </View>
                  <Pressable onPress={() => setViewFilter('pinned')} style={styles.showAllBtn}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: semantic.primary }}>
                      Show All
                    </Text>
                    <ChevronRight size={13} color={semantic.primary} />
                  </Pressable>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pinnedStrip}>
                  {pinnedNotes.slice(0, 6).map((pn) => (
                    <View key={pn.id} style={{ width: layout.isMobile ? 235 : 275 }}>
                      <NoteCard
                        note={pn}
                        compact
                        onPress={() => openNoteEditor(pn)}
                        onTogglePin={() => togglePinNote(pn.id)}
                        onToggleBookmark={() => toggleBookmarkNote(pn.id)}
                        onDuplicate={() => duplicateNote(pn.id)}
                        onArchive={() => archiveNote(pn.id, !pn.archived)}
                        onExport={() => exportNoteDocuments([pn], 'pdf')}
                        onDelete={() => confirmDelete(pn)}
                      />
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {bookmarkedNotes.length > 0 && viewFilter === 'all' && !searchQuery && (
              <View style={styles.bookmarkBar}>
                <Star size={14} color={semantic.noteAccent} fill={semantic.noteAccent} />
                <Text style={[styles.bmLabel, { color: semantic.textSecondary }]}>
                  Bookmarked ({bookmarkedNotes.length}):
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {bookmarkedNotes.map((bn) => (
                    <Pressable
                      key={bn.id}
                      onPress={() => openNoteEditor(bn)}
                      style={[
                        styles.bmChip,
                        { backgroundColor: semantic.warningBg, borderColor: `${semantic.noteAccent}40` },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: semantic.textPrimary }}>
                        {bn.title}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* 5. Main Grid + Tablet Pen Tools Quick Card */}
            <View style={styles.mainSplit}>
              <View style={{ flex: 1, minWidth: 0 }}>
                {displayedNotes.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCard,
                      { backgroundColor: semantic.surface, borderColor: semantic.border },
                    ]}
                  >
                    <EmptyState
                      icon={<FileText size={22} color={semantic.noteAccent} />}
                      title="No notes match your filter"
                      subtitle="Create a rich-text note, interactive checklist, table, or tablet sketch."
                      actionLabel="New Note"
                      onAction={() => setNewPickerOpen(true)}
                    />
                  </View>
                ) : (
                  <View style={[styles.notesGrid, gridCols > 1 && styles.notesGridRow]}>
                    {displayedNotes.map((item) => {
                      const colStyle =
                        gridCols === 3
                          ? styles.colThird
                          : gridCols === 2
                            ? styles.colHalf
                            : styles.colFull;
                      return (
                        <View key={item.id} style={colStyle}>
                          <NoteCard
                            note={item}
                            notebookName={
                              item.notebookId ? notebookMap.get(item.notebookId)?.name : undefined
                            }
                            onPress={() => openNoteEditor(item)}
                            onTogglePin={() => togglePinNote(item.id)}
                            onToggleBookmark={() => toggleBookmarkNote(item.id)}
                            onDuplicate={() => duplicateNote(item.id)}
                            onArchive={() => archiveNote(item.id, !item.archived)}
                            onExport={() => exportNoteDocuments([item], 'pdf')}
                            onDelete={() => confirmDelete(item)}
                          />
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Right Quick Card on Tablet Landscape / Desktop */}
              {showTabletPenCard && (
                <View
                  style={[
                    styles.penSideCard,
                    { backgroundColor: semantic.surface, borderColor: semantic.border },
                    !isDark && ThemeShadows.md,
                  ]}
                >
                  <View style={styles.penCardHead}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.penCardTitle, { color: semantic.textPrimary }]}>
                        Tablet Pen Tools
                      </Text>
                      <Text style={[styles.penCardSub, { color: semantic.textMuted }]}>
                        Create, write, draw, and organize freely.
                      </Text>
                    </View>
                    <Pressable onPress={() => setQuickPenToolsOpen(false)} hitSlop={8}>
                      <X size={15} color={semantic.textMuted} />
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={() => {
                      updateStylusPreferences({ tool: 'hb_pencil' });
                      handleCreateByType('handwritten');
                    }}
                    style={[
                      styles.penQuickBtn,
                      { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}35` },
                    ]}
                  >
                    <Pencil size={15} color={semantic.primary} />
                    <Text style={[styles.penQuickTxt, { color: semantic.textPrimary }]}>Pencil</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      updateStylusPreferences({ tool: 'highlighter' });
                      handleCreateByType('handwritten');
                    }}
                    style={[
                      styles.penQuickBtn,
                      { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                    ]}
                  >
                    <Highlighter size={15} color={semantic.noteAccent} />
                    <Text style={[styles.penQuickTxt, { color: semantic.textPrimary }]}>
                      Highlighter
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      updateStylusPreferences({ tool: 'eraser_stroke' });
                      handleCreateByType('drawing');
                    }}
                    style={[
                      styles.penQuickBtn,
                      { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                    ]}
                  >
                    <Eraser size={15} color={semantic.textSecondary} />
                    <Text style={[styles.penQuickTxt, { color: semantic.textPrimary }]}>
                      Drawing Canvas
                    </Text>
                  </Pressable>

                  <View style={{ gap: 6 }}>
                    <Text style={[styles.penMiniLbl, { color: semantic.textSecondary }]}>
                      Color Palette
                    </Text>
                    <View style={styles.dotsRow}>
                      {PALETTE_DOTS.map((hex) => {
                        const active = stylusPrefs.color === hex;
                        return (
                          <Pressable
                            key={hex}
                            onPress={() => updateStylusPreferences({ color: hex })}
                            style={[
                              styles.dotSwatch,
                              { backgroundColor: hex },
                              active && { borderWidth: 2, borderColor: semantic.textPrimary },
                            ]}
                          />
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.toggleRow}>
                    <Text style={[styles.toggleLbl, { color: semantic.textPrimary }]}>
                      Palm Rejection
                    </Text>
                    <Switch
                      value={stylusPrefs.palmRejection}
                      onValueChange={(v) => updateStylusPreferences({ palmRejection: v })}
                      trackColor={{ false: semantic.border, true: semantic.primary }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <Pressable
                    onPress={() => handleCreateByType('table')}
                    style={[
                      styles.penQuickBtn,
                      { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                    ]}
                  >
                    <Table2 size={15} color={semantic.primary} />
                    <Text style={[styles.penQuickTxt, { color: semantic.textPrimary, flex: 1 }]}>
                      Table Creation
                    </Text>
                    <ChevronRight size={14} color={semantic.textMuted} />
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        <NewNotePickerModal
          visible={newPickerOpen}
          isMobile={layout.isMobile}
          customTemplates={customNoteTemplates}
          onClose={() => setNewPickerOpen(false)}
          onSelectType={handleCreateByType}
          onSelectTemplate={handleCreateFromTemplate}
        />

        {/* Create Notebook Modal */}
        <ResponsiveModal
          visible={nbModalOpen}
          onClose={() => setNbModalOpen(false)}
          title="Create Notebook"
          subtitle="Organize notes into distinct themed notebooks"
          footer={
            <Pressable
              onPress={async () => {
                if (!newNbName.trim()) return;
                const now = new Date().toISOString();
                const nb: NotebookItem = {
                  id: generateUniqueId('nb'),
                  name: newNbName.trim(),
                  coverColor: newNbColor,
                  coverDesign: 'gradient',
                  icon: 'book',
                  sections: ['General'],
                  archived: false,
                  createdAt: now,
                  updatedAt: now,
                };
                await saveNotebook(nb);
                setSelectedNotebookId(nb.id);
                setNewNbName('');
                setNbModalOpen(false);
              }}
              style={[styles.modalSaveBtn, { backgroundColor: semantic.primary }]}
            >
              <Text style={styles.newNoteTxt}>Create Notebook</Text>
            </Pressable>
          }
        >
          <View style={{ gap: 12 }}>
            <TextInput
              value={newNbName}
              onChangeText={setNewNbName}
              placeholder="e.g. Architecture, Exam Prep, Finance"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.modalInput,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
            <View style={styles.dotsRow}>
              {NOTE_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setNewNbColor(c)}
                  style={[
                    styles.dotSwatch,
                    { backgroundColor: c },
                    newNbColor === c && { borderWidth: 2, borderColor: semantic.textPrimary },
                  ]}
                />
              ))}
            </View>
          </View>
        </ResponsiveModal>

        {/* Create Custom Category Modal */}
        <ResponsiveModal
          visible={catModalOpen}
          onClose={() => setCatModalOpen(false)}
          title="Create Custom Category"
          footer={
            <Pressable
              onPress={async () => {
                if (!newCatName.trim()) return;
                const cat: CustomNoteCategory = {
                  id: newCatName.trim(),
                  label: newCatName.trim(),
                  color: newCatColor,
                  icon: 'tag',
                };
                await saveCustomNoteCategory(cat);
                setSelectedCategory(cat.id);
                setNewCatName('');
                setCatModalOpen(false);
              }}
              style={[styles.modalSaveBtn, { backgroundColor: semantic.primary }]}
            >
              <Text style={styles.newNoteTxt}>Save Category</Text>
            </Pressable>
          }
        >
          <View style={{ gap: 12 }}>
            <TextInput
              value={newCatName}
              onChangeText={setNewCatName}
              placeholder="Category name..."
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.modalInput,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
            <View style={styles.dotsRow}>
              {NOTE_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setNewCatColor(c)}
                  style={[
                    styles.dotSwatch,
                    { backgroundColor: c },
                    newCatColor === c && { borderWidth: 2, borderColor: semantic.textPrimary },
                  ]}
                />
              ))}
            </View>
          </View>
        </ResponsiveModal>

        <CustomAlertModal
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          icon={alertConfig.icon}
          iconColor={alertConfig.iconColor}
          buttons={alertConfig.buttons}
          onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
        />
      </PageLockGuard>
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 18 },
  stage: { width: '100%', maxWidth: 1380, alignSelf: 'center', gap: 14 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, minWidth: 220, flex: 1 },
  headerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 22, letterSpacing: -0.3 },
  pageSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 13, marginTop: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionChipTxt: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
    textTransform: 'capitalize',
  },
  newNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 15,
    borderRadius: 11,
  },
  newNoteTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13, color: '#FFFFFF' },
  dropStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    flexWrap: 'wrap',
  },
  stripPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  searchCard: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 10 },
  searchBox: {
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  catRow: { gap: 7 },
  catChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 9, borderWidth: 1 },
  catChipTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  notebooksRow: { gap: 10 },
  nbCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    minWidth: 165,
    maxWidth: 210,
  },
  nbCover: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  nbTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13 },
  nbSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11 },
  nbAddCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  pinnedSection: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14.5 },
  showAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  pinnedStrip: { gap: 12 },
  bookmarkBar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bmLabel: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  bmChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  mainSplit: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24 },
  notesGrid: { gap: 12 },
  notesGridRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch' },
  colFull: { width: '100%' },
  colHalf: { width: '48.8%', minWidth: 260, flexGrow: 1 },
  colThird: { width: '32.2%', minWidth: 250, flexGrow: 1 },
  penSideCard: {
    width: 245,
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 11,
  },
  penCardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  penCardTitle: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 15 },
  penCardSub: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 11.5, marginTop: 2 },
  penQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
  },
  penQuickTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 13 },
  penMiniLbl: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11.5 },
  dotsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  dotSwatch: { width: 24, height: 24, borderRadius: 12 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleLbl: { fontFamily: ThemeTypography.fonts.bodyMedium, fontSize: 12.5 },
  modalSaveBtn: {
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInput: {
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
});
