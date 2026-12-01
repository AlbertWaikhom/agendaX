import { Database } from '../database';
import {
  CustomNoteCategory,
  NoteItem,
  NoteRevision,
  NoteTemplateItem,
  NoteType,
  NotebookItem,
} from '../../types';

function serializeDocumentPayload(note: NoteItem): string | null {
  if (
    !note.pages &&
    !note.checklists &&
    !note.tables &&
    !note.attachments &&
    !note.activePageId
  ) {
    return null;
  }
  return JSON.stringify({
    activePageId: note.activePageId,
    pages: note.pages,
    checklists: note.checklists,
    tables: note.tables,
    attachments: note.attachments,
  });
}

function mapRowToNote(r: any): NoteItem {
  let tags: string[] | undefined;
  if (r.tags_json) {
    try {
      tags = JSON.parse(r.tags_json);
    } catch {
      tags = undefined;
    }
  }

  let doc: any = {};
  if (r.document_json) {
    try {
      doc = JSON.parse(r.document_json) || {};
    } catch {
      doc = {};
    }
  }

  return {
    id: r.id,
    title: r.title,
    content: r.content,
    category: r.category || 'General',
    folder: r.folder || undefined,
    notebookId: r.notebook_id || undefined,
    section: r.section || undefined,
    noteType: (r.note_type as NoteType) || 'text',
    tags,
    color: r.color || undefined,
    pinned: Boolean(r.pinned),
    bookmarked: Boolean(r.bookmarked),
    archived: Boolean(r.archived),
    pageOrder: r.page_order !== null && r.page_order !== undefined ? Number(r.page_order) : 0,
    codeLanguage: r.code_language || undefined,
    activePageId: doc.activePageId,
    pages: Array.isArray(doc.pages) ? doc.pages : undefined,
    checklists: Array.isArray(doc.checklists) ? doc.checklists : undefined,
    tables: Array.isArray(doc.tables) ? doc.tables : undefined,
    attachments: Array.isArray(doc.attachments) ? doc.attachments : undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export const NoteRepository = {
  async getAllNotes(): Promise<NoteItem[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, title, content, category, folder, notebook_id, section, note_type,
              tags_json, color, pinned, bookmarked, archived, page_order, code_language,
              document_json, created_at, updated_at
       FROM notes ORDER BY pinned DESC, updated_at DESC;`
    );
    return rows.map(mapRowToNote);
  },

  async insertNote(note: NoteItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT INTO notes (
         id, title, content, category, folder, notebook_id, section, note_type,
         tags_json, color, pinned, bookmarked, archived, page_order, code_language,
         document_json, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        note.id,
        note.title,
        note.content,
        note.category || 'General',
        note.folder || null,
        note.notebookId || null,
        note.section || null,
        note.noteType || 'text',
        note.tags ? JSON.stringify(note.tags) : null,
        note.color || null,
        note.pinned ? 1 : 0,
        note.bookmarked ? 1 : 0,
        note.archived ? 1 : 0,
        note.pageOrder ?? 0,
        note.codeLanguage || null,
        serializeDocumentPayload(note),
        note.createdAt,
        note.updatedAt,
      ]
    );
  },

  async updateNote(note: NoteItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `UPDATE notes SET
         title = ?, content = ?, category = ?, folder = ?, notebook_id = ?, section = ?,
         note_type = ?, tags_json = ?, color = ?, pinned = ?, bookmarked = ?, archived = ?,
         page_order = ?, code_language = ?, document_json = ?, updated_at = ?
       WHERE id = ?;`,
      [
        note.title,
        note.content,
        note.category || 'General',
        note.folder || null,
        note.notebookId || null,
        note.section || null,
        note.noteType || 'text',
        note.tags ? JSON.stringify(note.tags) : null,
        note.color || null,
        note.pinned ? 1 : 0,
        note.bookmarked ? 1 : 0,
        note.archived ? 1 : 0,
        note.pageOrder ?? 0,
        note.codeLanguage || null,
        serializeDocumentPayload(note),
        note.updatedAt,
        note.id,
      ]
    );
  },

  async togglePinNote(id: string, pinned: boolean): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('UPDATE notes SET pinned = ?, updated_at = ? WHERE id = ?;', [
      pinned ? 1 : 0,
      new Date().toISOString(),
      id,
    ]);
  },

  async toggleBookmarkNote(id: string, bookmarked: boolean): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('UPDATE notes SET bookmarked = ?, updated_at = ? WHERE id = ?;', [
      bookmarked ? 1 : 0,
      new Date().toISOString(),
      id,
    ]);
  },

  async deleteNote(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM note_revisions WHERE note_id = ?;', [id]);
    await db.runAsync('DELETE FROM notes WHERE id = ?;', [id]);
  },

  async bulkInsertNotes(notes: NoteItem[]): Promise<void> {
    if (notes.length === 0) return;
    const db = await Database.getDatabaseAsync();
    for (const note of notes) {
      await db.runAsync(
        `INSERT OR REPLACE INTO notes (
           id, title, content, category, folder, notebook_id, section, note_type,
           tags_json, color, pinned, bookmarked, archived, page_order, code_language,
           document_json, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          note.id,
          note.title,
          note.content,
          note.category || 'General',
          note.folder || null,
          note.notebookId || null,
          note.section || null,
          note.noteType || 'text',
          note.tags ? JSON.stringify(note.tags) : null,
          note.color || null,
          note.pinned ? 1 : 0,
          note.bookmarked ? 1 : 0,
          note.archived ? 1 : 0,
          note.pageOrder ?? 0,
          note.codeLanguage || null,
          serializeDocumentPayload(note),
          note.createdAt,
          note.updatedAt,
        ]
      );
    }
  },

  async clearAllNotes(): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('DELETE FROM notes;');
    await db.runAsync('DELETE FROM notebooks;');
    await db.runAsync('DELETE FROM note_revisions;');
  },

  async countNotes(): Promise<number> {
    const db = await Database.getDatabaseAsync();
    const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM notes;');
    return result?.count || 0;
  },

  // ---------------- NOTEBOOKS ----------------
  async ensureDefaultNotebooks(): Promise<NotebookItem[]> {
    const existing = await this.getAllNotebooks();
    if (existing.length > 0) return existing;

    const now = new Date().toISOString();
    const defaults: NotebookItem[] = [
      {
        id: 'nb_work',
        name: 'Work Notebook',
        description: 'Meeting notes, planning & technical docs',
        coverColor: '#4379DE',
        coverDesign: 'gradient',
        icon: 'briefcase',
        sections: ['Meeting Notes', 'Project Planning', 'Technical Documentation'],
        archived: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'nb_personal',
        name: 'Personal Notebook',
        description: 'Daily journal, reflections & ideas',
        coverColor: '#9B6BE8',
        coverDesign: 'minimal',
        icon: 'sparkles',
        sections: ['Daily Journal', 'Ideas', 'Personal Goals'],
        archived: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'nb_study',
        name: 'Study Notebook',
        description: 'Research, subjects & Cornell notes',
        coverColor: '#27BF91',
        coverDesign: 'grid',
        icon: 'book-open',
        sections: ['Subject Notes', 'Research', 'Handwritten Pages'],
        archived: false,
        createdAt: now,
        updatedAt: now,
      },
    ];
    for (const nb of defaults) {
      await this.upsertNotebook(nb);
    }
    return defaults;
  },

  async getAllNotebooks(): Promise<NotebookItem[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, name, description, cover_color, cover_design, icon, sections_json,
              archived, created_at, updated_at
       FROM notebooks ORDER BY updated_at DESC;`
    );
    return rows.map((r) => {
      let sections: string[] = [];
      if (r.sections_json) {
        try {
          sections = JSON.parse(r.sections_json) || [];
        } catch {}
      }
      return {
        id: r.id,
        name: r.name,
        description: r.description || undefined,
        coverColor: r.cover_color || '#635BDB',
        coverDesign: (r.cover_design as any) || 'gradient',
        icon: r.icon || 'book',
        sections,
        archived: Boolean(r.archived),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  },

  async upsertNotebook(nb: NotebookItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT OR REPLACE INTO notebooks (
         id, name, description, cover_color, cover_design, icon, sections_json,
         archived, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        nb.id,
        nb.name,
        nb.description || null,
        nb.coverColor,
        nb.coverDesign,
        nb.icon,
        JSON.stringify(nb.sections || []),
        nb.archived ? 1 : 0,
        nb.createdAt,
        nb.updatedAt,
      ]
    );
  },

  async deleteNotebook(id: string): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync('UPDATE notes SET notebook_id = NULL WHERE notebook_id = ?;', [id]);
    await db.runAsync('DELETE FROM notebooks WHERE id = ?;', [id]);
  },

  // ---------------- CUSTOM CATEGORIES, TEMPLATES, REVISIONS, PREFERENCES ----------------
  async getCustomCategories(): Promise<CustomNoteCategory[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      'SELECT id, label, color, icon FROM note_categories ORDER BY label ASC;'
    );
    return rows.map((r) => ({
      id: r.id,
      label: r.label,
      color: r.color || '#635BDB',
      icon: r.icon || 'tag',
    }));
  },

  async upsertCustomCategory(cat: CustomNoteCategory): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      'INSERT OR REPLACE INTO note_categories (id, label, color, icon) VALUES (?, ?, ?, ?);',
      [cat.id, cat.label, cat.color, cat.icon]
    );
  },

  async getCustomTemplates(): Promise<NoteTemplateItem[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      'SELECT id, payload_json FROM note_templates ORDER BY created_at DESC;'
    );
    const out: NoteTemplateItem[] = [];
    for (const r of rows) {
      try {
        out.push(JSON.parse(r.payload_json));
      } catch {}
    }
    return out;
  },

  async saveCustomTemplate(tpl: NoteTemplateItem): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT OR REPLACE INTO note_templates (id, name, template_group, description, payload_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [
        tpl.id,
        tpl.name,
        tpl.group || 'Custom',
        tpl.description,
        JSON.stringify(tpl),
        new Date().toISOString(),
      ]
    );
  },

  async getRevisionsForNote(noteId: string): Promise<NoteRevision[]> {
    const db = await Database.getDatabaseAsync();
    const rows = await db.getAllAsync<any>(
      `SELECT id, title, content_preview, snapshot_json, saved_at
       FROM note_revisions WHERE note_id = ? ORDER BY saved_at DESC LIMIT 12;`,
      [noteId]
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      contentPreview: r.content_preview || '',
      snapshotJson: r.snapshot_json,
      savedAt: r.saved_at,
    }));
  },

  async insertRevision(noteId: string, rev: NoteRevision): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      `INSERT INTO note_revisions (id, note_id, title, content_preview, snapshot_json, saved_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [rev.id, noteId, rev.title, rev.contentPreview, rev.snapshotJson, rev.savedAt]
    );
    // Prune older revisions beyond 15 per note
    await db.runAsync(
      `DELETE FROM note_revisions
       WHERE note_id = ? AND id NOT IN (
         SELECT id FROM note_revisions WHERE note_id = ? ORDER BY saved_at DESC LIMIT 15
       );`,
      [noteId, noteId]
    );
  },

  async getEditorPreference<T = any>(key: string): Promise<T | null> {
    const db = await Database.getDatabaseAsync();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM editor_preferences WHERE key = ?;',
      [key]
    );
    if (!row) return null;
    try {
      return JSON.parse(row.value) as T;
    } catch {
      return null;
    }
  },

  async setEditorPreference(key: string, value: any): Promise<void> {
    const db = await Database.getDatabaseAsync();
    await db.runAsync(
      'INSERT OR REPLACE INTO editor_preferences (key, value) VALUES (?, ?);',
      [key, JSON.stringify(value)]
    );
  },
};
