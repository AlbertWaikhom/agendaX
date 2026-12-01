import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import JSZip from 'jszip';
import { FileStorage } from '../../storage/fileStorage';
import { sanitizeArchiveEntryPath, sha256Bytes, uint8ArrayToBase64 } from './fileIntegrity.service';

export interface MediaRestoreResult {
  restoredCount: number;
  restoredBytes: number;
  webMediaCache: Record<string, { mimeType: string; base64: string }>;
  restoredPaths: Set<string>;
}

const RESTORE_BATCH_SIZE = 10;

function inferMimeTypeFromRelPath(relPath: string): string {
  const ext = relPath.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'svg':
      return 'image/svg+xml';
    case 'pdf':
      return 'application/pdf';
    case 'mp3':
      return 'audio/mpeg';
    case 'm4a':
    case 'aac':
      return 'audio/mp4';
    case 'wav':
      return 'audio/wav';
    case 'mp4':
      return 'video/mp4';
    default:
      return 'application/octet-stream';
  }
}

/**
 * Restores physical media & document files from a validated ZIP archive onto the current device.
 * Checks checksums where provided, ensures nested parent folders, and populates web cache if on web.
 */
export async function restoreMediaFromZip(
  zip: JSZip,
  expectedChecksums?: Map<string, string>,
  onProgress?: (restored: number, total: number) => void
): Promise<MediaRestoreResult> {
  const mediaKeys = Object.keys(zip.files).filter((rawKey) => {
    const safe = sanitizeArchiveEntryPath(rawKey);
    if (!safe || zip.files[rawKey].dir) return false;
    return safe.startsWith('media/') || safe.startsWith('documents/');
  });

  if (Platform.OS !== 'web') {
    await FileStorage.ensureDirectoriesAsync();
  }

  let restoredCount = 0;
  let restoredBytes = 0;
  const restoredPaths = new Set<string>();
  const webMediaCache: Record<string, { mimeType: string; base64: string }> = {};
  const rootDir = Platform.OS !== 'web' ? FileStorage.getRootDirectory() : null;

  for (let i = 0; i < mediaKeys.length; i += RESTORE_BATCH_SIZE) {
    const batch = mediaKeys.slice(i, i + RESTORE_BATCH_SIZE);
    await Promise.all(
      batch.map(async (rawKey) => {
        const safeRel = sanitizeArchiveEntryPath(rawKey)!;
        const entry = zip.files[rawKey];
        if (!entry) return;

        const bytes = await entry.async('uint8array');
        const expectedSha = expectedChecksums?.get(safeRel);
        if (expectedSha) {
          const actualSha = await sha256Bytes(bytes);
          if (actualSha !== expectedSha) {
            throw new Error(`Checksum verification failed for media asset: ${safeRel}`);
          }
        }

        if (Platform.OS !== 'web' && rootDir) {
          await FileStorage.ensureParentDirectoryForRelativePath(safeRel);
          const destFile = new File(rootDir, safeRel);
          if (!destFile.exists) {
            destFile.create({ intermediates: true, overwrite: true });
          }
          destFile.write(bytes);
        } else if (bytes.length <= 2.5 * 1024 * 1024) {
          webMediaCache[safeRel] = {
            mimeType: inferMimeTypeFromRelPath(safeRel),
            base64: uint8ArrayToBase64(bytes),
          };
        }

        restoredCount += 1;
        restoredBytes += bytes.length;
        restoredPaths.add(safeRel);
      })
    );
    onProgress?.(Math.min(i + batch.length, mediaKeys.length), mediaKeys.length);
  }

  return {
    restoredCount,
    restoredBytes,
    webMediaCache,
    restoredPaths,
  };
}
