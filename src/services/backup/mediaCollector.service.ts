import { Platform } from 'react-native';
import { Directory, File } from 'expo-file-system';
import { FileStorage } from '../../storage/fileStorage';
import { CompleteWorkspaceSnapshot, ManifestFileChecksum } from './backupManifest';
import { base64ToUint8Array, sha256Bytes, uint8ArrayToBase64 } from './fileIntegrity.service';
import { MediaBucket, toPortableRelativePath } from './pathMigration.service';

export interface CollectedMediaEntry {
  sourceRef: string;
  relativePath: string;
  bytes: Uint8Array;
  size: number;
  sha256: string;
  mimeType: string;
}

export interface MediaCollectionResult {
  entries: CollectedMediaEntry[];
  dedupedFiles: ManifestFileChecksum[];
  pathMap: Map<string, string>;
  totalBytes: number;
  inlineWebMedia: Record<string, { mimeType: string; base64: string; sha256: string }>;
}

const BATCH_SIZE = 12;

function inferMimeFromPath(path: string, fallback = 'application/octet-stream'): string {
  const ext = path.split('.').pop()?.toLowerCase();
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
      return fallback;
  }
}

async function readSourceBytes(sourceRef: string): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  if (!sourceRef) return null;

  // Handle data URIs (Web images / canvas / audio recordings / inline docs)
  if (sourceRef.startsWith('data:')) {
    const match = sourceRef.match(/^data:([^;]+);base64,(.+)$/s);
    if (match) {
      return {
        mimeType: match[1] || 'application/octet-stream',
        bytes: base64ToUint8Array(match[2]),
      };
    }
    return null;
  }

  // Skip remote HTTP links unless cached locally
  if (sourceRef.startsWith('http://') || sourceRef.startsWith('https://')) {
    return null;
  }

  if (Platform.OS === 'web') {
    if (sourceRef.startsWith('blob:')) {
      try {
        const res = await fetch(sourceRef);
        const buf = await res.arrayBuffer();
        const mimeType = res.headers.get('content-type') || 'application/octet-stream';
        return { bytes: new Uint8Array(buf), mimeType };
      } catch {
        return null;
      }
    }
    return null;
  }

  try {
    const rootDir = FileStorage.getRootDirectory();
    const resolvedUri =
      sourceRef.startsWith('media/') || sourceRef.startsWith('documents/')
        ? new File(rootDir, sourceRef).uri
        : sourceRef;
    const f = new File(resolvedUri);
    if (!f.exists) return null;
    const bytes = await f.bytes();
    return {
      bytes,
      mimeType: inferMimeFromPath(resolvedUri),
    };
  } catch (e) {
    console.warn('[MediaCollector] Could not read file:', sourceRef, e);
    return null;
  }
}

function scanNativeDirectoryRecursively(dir: Directory, prefix: string, results: Array<{ ref: string; bucket: MediaBucket; relPath: string }>): void {
  try {
    if (!dir.exists) return;
    const entries = dir.list();
    for (const entry of entries) {
      if (entry instanceof Directory) {
        scanNativeDirectoryRecursively(entry, `${prefix}/${entry.name}`, results);
      } else if (entry instanceof File) {
        results.push({
          ref: entry.uri,
          bucket: 'attachments',
          relPath: `${prefix}/${entry.name}`,
        });
      }
    }
  } catch {
    // Directory might be empty or unreadable
  }
}

/**
 * Collects all physical media files referenced by any record across AgendaX
 * in asynchronous batches, deduplicating identical file contents by SHA-256.
 */
export async function collectWorkspaceMedia(
  snapshot: CompleteWorkspaceSnapshot,
  onBatchProgress?: (processed: number, total: number) => void
): Promise<MediaCollectionResult> {
  const candidates: Array<{ sourceRef: string; bucket: MediaBucket; preferredRel?: string; mimeHint?: string }> = [];
  const seenRefs = new Set<string>();

  const pushCandidate = (
    sourceRef: string | undefined,
    bucket: MediaBucket,
    preferredRel?: string,
    mimeHint?: string
  ) => {
    if (!sourceRef || seenRefs.has(sourceRef)) return;
    seenRefs.add(sourceRef);
    candidates.push({ sourceRef, bucket, preferredRel, mimeHint });
  };

  // 1. Database attachment records
  for (const att of snapshot.attachments || []) {
    const bucket: MediaBucket =
      att.parentType === 'expense'
        ? 'receipts'
        : att.parentType === 'note'
          ? att.mimeType?.startsWith('audio/')
            ? 'recordings'
            : att.mimeType === 'application/pdf'
              ? 'documents/notebook-assets'
              : 'notes'
          : 'attachments';
    const rel = att.relativePath?.replace(/^\//, '');
    pushCandidate(rel || att.fileName, bucket, rel, att.mimeType);
  }

  // 2. Profile avatar
  pushCandidate(snapshot.user?.avatarUri, 'profile');

  // 3. Tasks & Events media
  for (const t of snapshot.tasks || []) {
    pushCandidate(t.mediaUri, 'attachments');
  }
  for (const e of snapshot.events || []) {
    pushCandidate(e.imageUri, 'attachments');
  }

  // 4. Expense receipts & Subscription custom icons
  for (const exp of snapshot.expenses || []) {
    pushCandidate(exp.receiptUri, 'receipts');
  }
  for (const sub of snapshot.subscriptions || []) {
    pushCandidate(sub.customIconUri, 'custom-icons');
  }

  // 5. URL preview images
  for (const u of snapshot.urls || []) {
    pushCandidate(u.previewImageUri, 'attachments');
  }

  // 6. Notes attachments (images, drawings, paintings, audio recordings, PDFs)
  for (const n of snapshot.notes || []) {
    for (const att of n.attachments || []) {
      const bucket: MediaBucket =
        att.type === 'audio'
          ? 'recordings'
          : att.type === 'pdf'
            ? 'documents/notebook-assets'
            : 'notes';
      pushCandidate(att.uri, bucket, undefined, att.mimeType);
    }
  }

  // 7. Native filesystem scan for any persistent files under AgendaX/media or AgendaX/documents
  if (Platform.OS !== 'web') {
    const rootDir = FileStorage.getRootDirectory();
    const nativeFiles: Array<{ ref: string; bucket: MediaBucket; relPath: string }> = [];
    scanNativeDirectoryRecursively(new Directory(rootDir, 'media'), 'media', nativeFiles);
    scanNativeDirectoryRecursively(new Directory(rootDir, 'documents'), 'documents', nativeFiles);
    for (const nf of nativeFiles) {
      if (!seenRefs.has(nf.relPath) && !seenRefs.has(nf.ref)) {
        pushCandidate(nf.ref, nf.bucket, nf.relPath);
      }
    }
  }

  const hashToRelPath = new Map<string, string>();
  const pathMap = new Map<string, string>();
  const entries: CollectedMediaEntry[] = [];
  const dedupedFiles: ManifestFileChecksum[] = [];
  const inlineWebMedia: Record<string, { mimeType: string; base64: string; sha256: string }> = {};
  let totalBytes = 0;

  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (item) => {
        const readRes = await readSourceBytes(item.sourceRef);
        if (!readRes || readRes.bytes.length === 0) return;

        const mimeType = item.mimeHint || readRes.mimeType;
        const sha256 = await sha256Bytes(readRes.bytes);

        let targetRel = item.preferredRel || toPortableRelativePath(item.sourceRef, item.bucket);
        if (targetRel.startsWith('data:') || !targetRel.includes('/')) {
          const ext = mimeType.split('/')[1]?.split('+')[0] || 'bin';
          targetRel = `${item.bucket.startsWith('documents/') ? item.bucket : `media/${item.bucket}`}/asset_${sha256.slice(0, 12)}.${ext}`;
        }

        // Deduplicate identical physical files while preserving path mapping
        if (hashToRelPath.has(sha256)) {
          const canonicalRel = hashToRelPath.get(sha256)!;
          pathMap.set(item.sourceRef, canonicalRel);
          dedupedFiles.push({
            relativePath: targetRel,
            size: readRes.bytes.length,
            sha256,
            deduplicatedFrom: canonicalRel,
          });
          return;
        }

        hashToRelPath.set(sha256, targetRel);
        pathMap.set(item.sourceRef, targetRel);
        totalBytes += readRes.bytes.length;

        entries.push({
          sourceRef: item.sourceRef,
          relativePath: targetRel,
          bytes: readRes.bytes,
          size: readRes.bytes.length,
          sha256,
          mimeType,
        });

        dedupedFiles.push({
          relativePath: targetRel,
          size: readRes.bytes.length,
          sha256,
        });

        // For data: URI compatibility across browser-to-browser transfers (< 2.5MB per inline media)
        if (Platform.OS === 'web' && readRes.bytes.length <= 2.5 * 1024 * 1024) {
          inlineWebMedia[targetRel] = {
            mimeType,
            base64: uint8ArrayToBase64(readRes.bytes),
            sha256,
          };
        }
      })
    );
    onBatchProgress?.(Math.min(i + batch.length, candidates.length), candidates.length);
  }

  return {
    entries,
    dedupedFiles,
    pathMap,
    totalBytes,
    inlineWebMedia,
  };
}
