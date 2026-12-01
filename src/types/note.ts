export type NoteType =
  | 'text'
  | 'handwritten'
  | 'drawing'
  | 'painting'
  | 'checklist'
  | 'table'
  | 'meeting'
  | 'journal'
  | 'code'
  | 'mixed';

export type PaperStyle =
  | 'blank'
  | 'cream'
  | 'dark'
  | 'ruled'
  | 'wide_ruled'
  | 'narrow_ruled'
  | 'grid'
  | 'dotted'
  | 'graph'
  | 'engineering'
  | 'cornell'
  | 'music_staff'
  | 'planner';

export type PaperSize = 'A4' | 'A5' | 'Letter' | 'Expandable';

export type StylusToolType =
  | 'hb_pencil'
  | '2b_pencil'
  | '4b_pencil'
  | '6b_pencil'
  | 'mechanical_pencil'
  | 'fine_pencil'
  | 'ballpoint_pen'
  | 'fountain_pen'
  | 'gel_pen'
  | 'fine_liner'
  | 'calligraphy_pen'
  | 'technical_pen'
  | 'highlighter'
  | 'marker'
  | 'basic_brush'
  | 'round_brush'
  | 'flat_brush'
  | 'airbrush'
  | 'watercolour_brush'
  | 'acrylic_brush'
  | 'charcoal_brush'
  | 'texture_brush'
  | 'spray_brush'
  | 'eraser_stroke'
  | 'eraser_partial'
  | 'eraser_object'
  | 'lasso'
  | 'line'
  | 'shape'
  | 'fill'
  | 'eyedropper';

export type ShapeKind =
  | 'line'
  | 'arrow'
  | 'rect'
  | 'rounded_rect'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'polygon'
  | 'flowchart_process'
  | 'flowchart_decision'
  | 'sticky'
  | 'text_label';

export interface StrokePoint {
  x: number;
  y: number;
  p?: number; // 0..1 pressure
  t?: number; // tilt degrees
}

export interface NoteStroke {
  id: string;
  pageId: string;
  layerId: string;
  tool: StylusToolType;
  color: string;
  thickness: number;
  opacity: number;
  points: StrokePoint[];
}

export interface NoteShapeObject {
  id: string;
  pageId: string;
  layerId: string;
  kind: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  fillColor?: string;
  strokeWidth: number;
  opacity: number;
  rotation?: number;
  label?: string;
  groupId?: string;
}

export interface NoteLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  indentLevel?: 0 | 1;
  linkedTaskId?: string;
}

export interface NoteTableData {
  id: string;
  title?: string;
  headers: string[];
  rows: string[][];
  cellColors?: Record<string, string>; // "r_c": "#HEX"
  alternatingRows?: boolean;
  borders?: boolean;
}

export interface NoteAttachmentRef {
  id: string;
  kind: 'image' | 'file' | 'audio';
  name: string;
  uri: string;
  mimeType?: string;
  createdAt: string;
}

export interface NotePage {
  id: string;
  title: string;
  paperStyle: PaperStyle;
  paperColor?: string;
  lineColor?: string;
  lineSpacing?: number;
  gridSize?: number;
  orientation: 'portrait' | 'landscape';
  pageSize: PaperSize;
  strokes: NoteStroke[];
  shapes: NoteShapeObject[];
  layers: NoteLayer[];
  activeLayerId: string;
  bookmarked?: boolean;
}

export interface NoteRevision {
  id: string;
  savedAt: string;
  title: string;
  contentPreview: string;
  snapshotJson: string;
}

export interface NotebookItem {
  id: string;
  name: string;
  description?: string;
  coverColor: string;
  coverDesign: 'gradient' | 'minimal' | 'ruled' | 'grid';
  icon: string;
  sections: string[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomNoteCategory {
  id: string;
  label: string;
  color: string;
  icon: string;
}

export interface NoteTemplateItem {
  id: string;
  name: string;
  group: 'Productivity' | 'Professional' | 'Education' | 'Personal' | 'Creative' | 'Custom';
  description: string;
  noteType: NoteType;
  paperStyle: PaperStyle;
  defaultCategory: string;
  defaultContent: string;
  defaultChecklists?: NoteChecklistItem[];
  defaultTables?: NoteTableData[];
  tabletOnly?: boolean;
}

export interface StylusPreferences {
  tool: StylusToolType;
  color: string;
  thickness: number;
  opacity: number;
  palmRejection: boolean;
  stylusOnly: boolean;
  pressureSensitivity: boolean;
  smoothing: boolean;
  autoShapeRecognition: boolean;
  leftHanded: boolean;
  recentColors: string[];
  favoriteColors: string[];
}
