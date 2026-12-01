import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { NoteItem } from '../types';
import { NoteStroke } from '../types/note';

export type NoteExportFormat = 'pdf' | 'markdown' | 'txt' | 'html' | 'agendax_json';

function strokesToInlineSvg(strokes: NoteStroke[]): string {
  if (!strokes || strokes.length === 0) return '';
  const paths = strokes
    .map((st) => {
      if (!st.points || st.points.length === 0) return '';
      const d = st.points
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ');
      return `<path d="${d}" stroke="${st.color}" stroke-width="${st.thickness}" stroke-opacity="${st.opacity}" fill="none" stroke-linecap="round" stroke-linejoin="round" />`;
    })
    .join('');
  return `<svg viewBox="0 0 800 500" style="width:100%;max-height:360px;background:#FFFFFF;border:1px solid #DFE6F0;border-radius:10px;">${paths}</svg>`;
}

export function buildNoteMarkdown(note: NoteItem): string {
  const lines: string[] = [`# ${note.title}`, '', `*Category:* ${note.category} • *Updated:* ${note.updatedAt.slice(0, 10)}`, ''];
  if (note.content) {
    lines.push(note.content, '');
  }
  if (note.checklists && note.checklists.length > 0) {
    lines.push('## Checklist');
    note.checklists.forEach((c) => {
      lines.push(`${c.indentLevel ? '  ' : ''}- [${c.completed ? 'x' : ' '}] ${c.text}`);
    });
    lines.push('');
  }
  if (note.tables && note.tables.length > 0) {
    note.tables.forEach((tbl) => {
      if (tbl.title) lines.push(`## ${tbl.title}`);
      lines.push(`| ${tbl.headers.join(' | ')} |`);
      lines.push(`| ${tbl.headers.map(() => '---').join(' | ')} |`);
      tbl.rows.forEach((r) => lines.push(`| ${r.join(' | ')} |`));
      lines.push('');
    });
  }
  return lines.join('\n');
}

export function buildNoteHTML(notes: NoteItem[]): string {
  const sections = notes
    .map((note) => {
      const checklistHtml =
        note.checklists && note.checklists.length > 0
          ? `<h3>Checklist</h3><ul>${note.checklists
              .map(
                (c) =>
                  `<li style="margin-left:${c.indentLevel ? 20 : 0}px">${
                    c.completed ? '☑' : '☐'
                  } ${c.text}</li>`
              )
              .join('')}</ul>`
          : '';

      const tablesHtml = (note.tables || [])
        .map(
          (tbl) =>
            `${tbl.title ? `<h3>${tbl.title}</h3>` : ''}<table><thead><tr>${tbl.headers
              .map((h) => `<th>${h}</th>`)
              .join('')}</tr></thead><tbody>${tbl.rows
              .map((r) => `<tr>${r.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
              .join('')}</tbody></table>`
        )
        .join('');

      const pagesSvg = (note.pages || [])
        .filter((p) => p.strokes && p.strokes.length > 0)
        .map((p) => `<div style="margin-top:12px;"><div style="font-size:11px;color:#68758B;margin-bottom:4px;">${p.title}</div>${strokesToInlineSvg(p.strokes)}</div>`)
        .join('');

      return `
        <article style="margin-bottom:28px;padding-bottom:20px;border-bottom:1px solid #DFE6F0;">
          <h1 style="margin:0 0 6px;color:#172033;font-size:20px;">${note.title}</h1>
          <div style="color:#68758B;font-size:12px;margin-bottom:12px;">${note.category} • ${note.noteType || 'text'} • Updated ${note.updatedAt.slice(0, 10)}</div>
          <div style="white-space:pre-wrap;line-height:1.6;font-size:14px;">${note.content || ''}</div>
          ${checklistHtml}
          ${tablesHtml}
          ${pagesSvg}
        </article>`;
    })
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:28px;color:#172033;}
    table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12px;}
    th{background:#F0F4FA;text-align:left;padding:8px;border:1px solid #DFE6F0;}
    td{padding:8px;border:1px solid #EEF2F7;}
    .foot{text-align:center;color:#68758B;font-size:11px;margin-top:24px;}
  </style></head><body>${sections}<div class="foot">Exported locally from AgendaX • Plan. Organize. Track.</div></body></html>`;
}

export async function exportNoteDocuments(
  notes: NoteItem[],
  format: NoteExportFormat
): Promise<{ ok: boolean; message: string }> {
  if (notes.length === 0) {
    return { ok: false, message: 'No notes selected to export.' };
  }

  const baseName =
    notes.length === 1
      ? notes[0].title.replace(/[^a-z0-9]+/gi, '_').slice(0, 36) || 'agendax_note'
      : 'agendax_notebook_export';

  try {
    if (format === 'pdf') {
      const html = buildNoteHTML(notes);
      if (Platform.OS === 'web') {
        const w = window.open('', '_blank');
        if (w) {
          w.document.write(html);
          w.document.close();
          setTimeout(() => w.print(), 250);
          return { ok: true, message: 'Opened flattened PDF print preview (preserves handwriting & tables).' };
        }
        await Print.printAsync({ html });
        return { ok: true, message: 'Opened print dialog.' };
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
      }
      return { ok: true, message: 'PDF document generated (flattened visual output).' };
    }

    let content = '';
    let ext = 'txt';
    let mime = 'text/plain';

    if (format === 'markdown') {
      content = notes.map(buildNoteMarkdown).join('\n\n---\n\n');
      ext = 'md';
      mime = 'text/markdown';
    } else if (format === 'html') {
      content = buildNoteHTML(notes);
      ext = 'html';
      mime = 'text/html';
    } else if (format === 'agendax_json') {
      content = JSON.stringify({ app: 'AgendaX', format: 'agendax-notebook-v1', notes }, null, 2);
      ext = 'json';
      mime = 'application/json';
    } else {
      content = notes.map((n) => `${n.title}\n${'='.repeat(n.title.length)}\n${n.content}`).join('\n\n---\n\n');
      ext = 'txt';
      mime = 'text/plain';
    }

    const filename = `${baseName}.${ext}`;
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return {
        ok: true,
        message:
          format === 'agendax_json'
            ? `Exported ${filename} (preserves editable strokes, layers, tables & checklists).`
            : `Downloaded ${filename}.`,
      };
    }

    const file = new File(Paths.cache, filename);
    file.write(content);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: `Export ${filename}` });
    }
    return { ok: true, message: `Exported ${filename}` };
  } catch (e: any) {
    return { ok: false, message: e?.message || 'Note export failed' };
  }
}
