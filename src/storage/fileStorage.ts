import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

export interface StorageDirectories {
  root: string;
  database: string;
  media: {
    images: string;
    videos: string;
    audio: string;
    documents: string;
  };
  backups: string;
  temp: string;
}

const NESTED_MEDIA_FOLDERS = [
  ['media', 'images'],
  ['media', 'videos'],
  ['media', 'audio'],
  ['media', 'documents'],
  ['media', 'profile'],
  ['media', 'notes'],
  ['media', 'drawings'],
  ['media', 'paintings'],
  ['media', 'recordings'],
  ['media', 'receipts'],
  ['media', 'attachments'],
  ['media', 'notebook-covers'],
  ['media', 'custom-icons'],
  ['documents', 'notebook-assets'],
  ['documents', 'other-user-files'],
] as const;

export const FileStorage = {
  async ensureDirectoriesAsync(): Promise<void> {
    if (Platform.OS === 'web') return;

    try {
      const baseDir = Paths.document;
      const agendaXDir = new Directory(baseDir, 'AgendaX');
      if (!agendaXDir.exists) {
        agendaXDir.create({ intermediates: true, idempotent: true });
      }

      for (const top of ['database', 'media', 'documents', 'backups', 'temp']) {
        const dir = new Directory(agendaXDir, top);
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      }

      for (const segments of NESTED_MEDIA_FOLDERS) {
        let current = agendaXDir;
        for (const seg of segments) {
          current = new Directory(current, seg);
          if (!current.exists) {
            current.create({ intermediates: true, idempotent: true });
          }
        }
      }
    } catch (e) {
      console.warn('[FileStorage] Ensure directories warning:', e);
    }
  },

  async ensureParentDirectoryForRelativePath(relativePath: string): Promise<void> {
    if (Platform.OS === 'web') return;
    const clean = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = clean.split('/').filter(Boolean);
    if (parts.length <= 1) return;

    const dirParts = parts.slice(0, -1);
    let current = this.getRootDirectory();
    if (!current.exists) {
      current.create({ intermediates: true, idempotent: true });
    }
    for (const seg of dirParts) {
      current = new Directory(current, seg);
      if (!current.exists) {
        current.create({ intermediates: true, idempotent: true });
      }
    }
  },

  getRootDirectory(): Directory {
    return new Directory(Paths.document, 'AgendaX');
  },

  getMediaDirectory(category: 'images' | 'videos' | 'audio' | 'documents'): Directory {
    const root = this.getRootDirectory();
    const media = new Directory(root, 'media');
    return new Directory(media, category);
  },

  getBackupsDirectory(): Directory {
    const root = this.getRootDirectory();
    return new Directory(root, 'backups');
  },

  getTempDirectory(): Directory {
    const root = this.getRootDirectory();
    return new Directory(root, 'temp');
  },

  getAvailableDiskSpaceBytes(): number | null {
    if (Platform.OS === 'web') return null;
    try {
      const avail = (Paths as any).availableDiskSpace;
      return typeof avail === 'number' && Number.isFinite(avail) ? avail : null;
    } catch {
      return null;
    }
  },

  resolveUri(relativePath: string): string {
    if (!relativePath) return relativePath;
    if (Platform.OS === 'web') return relativePath;
    if (
      relativePath.startsWith('file://') ||
      relativePath.startsWith('http://') ||
      relativePath.startsWith('https://') ||
      relativePath.startsWith('data:')
    ) {
      return relativePath;
    }
    const cleanRelative = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const rootDir = this.getRootDirectory();
    const file = new File(rootDir, cleanRelative);
    return file.uri;
  },

  async cleanTempDirectory(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      const tempDir = this.getTempDirectory();
      if (tempDir.exists) {
        tempDir.delete();
        tempDir.create({ intermediates: true, idempotent: true });
      }
    } catch (e) {
      console.warn('[FileStorage] Error cleaning temp directory:', e);
    }
  },

  /**
   * Copy any source media (picker cache, content://, file://) into persistent AgendaX media directory
   */
  async copyMediaToStorageAsync(
    sourceUri: string,
    category: 'images' | 'videos' | 'audio' | 'documents' = 'images',
    suggestedFileName?: string
  ): Promise<string> {
    if (Platform.OS === 'web' || !sourceUri) return sourceUri;

    try {
      await this.ensureDirectoriesAsync();
      const targetDir = this.getMediaDirectory(category);
      const ext = suggestedFileName?.includes('.')
        ? suggestedFileName.split('.').pop()
        : sourceUri.includes('.')
          ? sourceUri.split('.').pop()?.split('?')[0] || 'jpg'
          : 'jpg';

      const fileName =
        suggestedFileName ||
        `${category.slice(0, 3)}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
      const destFile = new File(targetDir, fileName);

      const srcFile = new File(sourceUri);
      if (srcFile.exists) {
        srcFile.copy(destFile);
        return destFile.uri;
      }

      return sourceUri;
    } catch (e) {
      console.warn('[FileStorage] copyMediaToStorageAsync fallback:', e);
      return sourceUri;
    }
  },
};
