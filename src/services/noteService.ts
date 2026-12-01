import { NoteItem } from '../types';
import { NotePage, NoteType, PaperStyle, StylusPreferences } from '../types/note';
import { generateUniqueId } from '../utils';

export const NOTE_CATEGORIES = [
  { id: 'All', label: 'All', color: '#635BDB' },
  { id: 'General', label: 'General', color: '#635BDB' },
  { id: 'Work', label: 'Work', color: '#4379DE' },
  { id: 'Personal', label: 'Personal', color: '#EF6575' },
  { id: 'Ideas', label: 'Ideas', color: '#F5B942' },
  { id: 'Checklist', label: 'Checklist', color: '#27BF91' },
  { id: 'Code', label: 'Code & Tech', color: '#9B6BE8' },
  { id: 'Finance', label: 'Finance', color: '#14B8A6' },
  { id: 'Study', label: 'Study', color: '#3B82F6' },
  { id: 'Journal', label: 'Journal', color: '#F97316' },
  { id: 'Meeting Notes', label: 'Meeting Notes', color: '#635BDB' },
  { id: 'Research', label: 'Research', color: '#0EA5E9' },
  { id: 'Sketches', label: 'Sketches', color: '#EC4899' },
];

export const NOTE_COLORS = [
  '#635BDB', // Indigo
  '#4379DE', // Royal Blue
  '#27BF91', // Emerald
  '#F5B942', // Amber
  '#EF6575', // Coral
  '#9B6BE8', // Lavender
  '#0EA5E9', // Cyan
  '#F97316', // Orange
];

export const DEFAULT_STYLUS_PREFERENCES: StylusPreferences = {
  tool: 'hb_pencil',
  color: '#635BDB',
  thickness: 3,
  opacity: 1,
  palmRejection: true,
  stylusOnly: false,
  pressureSensitivity: true,
  smoothing: true,
  autoShapeRecognition: false,
  leftHanded: false,
  recentColors: ['#172033', '#635BDB', '#4379DE', '#27BF91', '#F5B942', '#EF6575'],
  favoriteColors: ['#635BDB', '#27BF91', '#F5B942'],
};

export function createBlankPage(
  paperStyle: PaperStyle = 'ruled',
  title = 'Page 1'
): NotePage {
  const layerId = generateUniqueId('lyr');
  return {
    id: generateUniqueId('pg'),
    title,
    paperStyle,
    orientation: 'portrait',
    pageSize: 'A4',
    strokes: [],
    shapes: [],
    layers: [
      {
        id: layerId,
        name: 'Layer 1',
        visible: true,
        locked: false,
        opacity: 1,
      },
    ],
    activeLayerId: layerId,
    bookmarked: false,
  };
}

export const NoteService = {
  createNote(params: {
    title: string;
    content: string;
    category?: string;
    color?: string;
    pinned?: boolean;
    bookmarked?: boolean;
    archived?: boolean;
    notebookId?: string;
    section?: string;
    noteType?: NoteType;
    tags?: string[];
    pages?: NotePage[];
    activePageId?: string;
    checklists?: NoteItem['checklists'];
    tables?: NoteItem['tables'];
    codeLanguage?: string;
    attachments?: NoteItem['attachments'];
  }): NoteItem {
    const now = new Date().toISOString();
    const initialPage = params.pages?.[0] || createBlankPage('ruled', 'Page 1');
    const pages = params.pages && params.pages.length > 0 ? params.pages : [initialPage];
    return {
      id: generateUniqueId('note'),
      title: params.title.trim() || 'Untitled Note',
      content: params.content,
      category: params.category?.trim() || 'General',
      color: params.color || NOTE_COLORS[0],
      pinned: !!params.pinned,
      bookmarked: !!params.bookmarked,
      archived: !!params.archived,
      notebookId: params.notebookId,
      section: params.section,
      noteType: params.noteType || 'text',
      tags: params.tags,
      pages,
      activePageId: params.activePageId || pages[0].id,
      checklists: params.checklists,
      tables: params.tables,
      codeLanguage: params.codeLanguage,
      attachments: params.attachments,
      createdAt: now,
      updatedAt: now,
    };
  },

  filterNotes(
    notes: NoteItem[],
    searchQuery: string = '',
    selectedCategory: string = 'All',
    options?: {
      notebookId?: string;
      viewFilter?: 'all' | 'recent' | 'pinned' | 'bookmarked' | 'archived' | 'handwritten' | 'text' | 'checklist' | 'drawing' | 'table';
      sortBy?: 'updated' | 'created' | 'title' | 'type';
    }
  ): NoteItem[] {
    let filtered = [...notes];

    // Archived filtering: hide archived unless explicitly requested
    if (options?.viewFilter === 'archived') {
      filtered = filtered.filter((n) => Boolean(n.archived));
    } else {
      filtered = filtered.filter((n) => !n.archived);
    }

    if (options?.notebookId && options.notebookId !== 'All') {
      filtered = filtered.filter((n) => n.notebookId === options.notebookId);
    }

    if (selectedCategory && selectedCategory !== 'All') {
      filtered = filtered.filter(
        (n) => n.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (options?.viewFilter) {
      switch (options.viewFilter) {
        case 'pinned':
          filtered = filtered.filter((n) => n.pinned);
          break;
        case 'bookmarked':
          filtered = filtered.filter(
            (n) => Boolean(n.bookmarked) || (n.pages || []).some((p) => p.bookmarked)
          );
          break;
        case 'handwritten':
          filtered = filtered.filter(
            (n) =>
              n.noteType === 'handwritten' ||
              (n.pages || []).some((p) => p.strokes && p.strokes.length > 0)
          );
          break;
        case 'text':
          filtered = filtered.filter(
            (n) => !n.noteType || n.noteType === 'text' || n.noteType === 'meeting' || n.noteType === 'journal' || n.noteType === 'code'
          );
          break;
        case 'checklist':
          filtered = filtered.filter(
            (n) => n.noteType === 'checklist' || (n.checklists && n.checklists.length > 0)
          );
          break;
        case 'drawing':
          filtered = filtered.filter(
            (n) => n.noteType === 'drawing' || n.noteType === 'painting'
          );
          break;
        case 'table':
          filtered = filtered.filter(
            (n) => n.noteType === 'table' || (n.tables && n.tables.length > 0)
          );
          break;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q) ||
          (n.section || '').toLowerCase().includes(q) ||
          (n.noteType || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q)) ||
          n.createdAt.slice(0, 10).includes(q) ||
          n.updatedAt.slice(0, 10).includes(q)
      );
    }

    return this.sortNotes(filtered, options?.sortBy || 'updated');
  },

  sortNotes(
    notes: NoteItem[],
    sortBy: 'updated' | 'created' | 'title' | 'type' = 'updated'
  ): NoteItem[] {
    return [...notes].sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'created') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'type') {
        return (a.noteType || 'text').localeCompare(b.noteType || 'text');
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  },

  getStats(notes: NoteItem[]) {
    const active = notes.filter((n) => !n.archived);
    return {
      total: active.length,
      pinnedCount: active.filter((n) => n.pinned).length,
      bookmarkedCount: active.filter((n) => n.bookmarked).length,
    };
  },
};

export function hasHandwrittenOrDrawingContent(note: NoteItem): boolean {
  return (note.pages || []).some(
    (p) => (p.strokes && p.strokes.length > 0) || (p.shapes && p.shapes.length > 0)
  );
}
