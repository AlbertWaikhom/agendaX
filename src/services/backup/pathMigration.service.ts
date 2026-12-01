import { FileStorage } from '../../storage/fileStorage';
import { CompleteWorkspaceSnapshot } from './backupManifest';

export type MediaBucket =
  | 'profile'
  | 'notes'
  | 'drawings'
  | 'paintings'
  | 'recordings'
  | 'receipts'
  | 'attachments'
  | 'notebook-covers'
  | 'custom-icons'
  | 'documents/notebook-assets'
  | 'documents/other-user-files';

/**
 * Extracts a safe file extension + clean filename from a URI or original filename.
 */
export function extractSafeFileName(sourceUri: string, fallbackPrefix: string, fallbackExt = 'bin'): string {
  const withoutQuery = sourceUri.split('?')[0].split('#')[0];
  const lastSeg = withoutQuery.split('/').pop()?.split('\\').pop() || '';
  const cleaned = lastSeg.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (cleaned && cleaned.includes('.') && cleaned.length >= 3) {
    return cleaned;
  }
  return `${fallbackPrefix}.${fallbackExt}`;
}

/**
 * Converts any device-specific URI (`file:///.../AgendaX/media/images/abc.jpg`, `content://...`, etc.)
 * into a portable archive relative path like `media/receipts/abc.jpg` or `documents/notebook-assets/doc.pdf`.
 */
export function toPortableRelativePath(uri: string, preferredBucket: MediaBucket): string {
  if (!uri) return '';
  const normalized = uri.replace(/\\/g, '/');

  // If already stored inside AgendaX portable subdirectories, keep clean relative structure
  const agendaXIdx = normalized.indexOf('AgendaX/');
  if (agendaXIdx >= 0) {
    const sub = normalized.slice(agendaXIdx + 'AgendaX/'.length).replace(/^\/+/, '');
    if (sub.startsWith('media/') || sub.startsWith('documents/')) {
      return sub;
    }
  }

  if (normalized.startsWith('media/') || normalized.startsWith('documents/')) {
    return normalized;
  }

  const fileName = extractSafeFileName(uri, `asset_${Date.now().toString(36)}`);
  if (preferredBucket.startsWith('documents/')) {
    return `${preferredBucket}/${fileName}`;
  }
  return `media/${preferredBucket}/${fileName}`;
}

/**
 * Resolves a portable relative archive path onto the current device's storage path.
 */
export function migrateRelativePathToDeviceUri(
  relativeOrUri: string | undefined,
  webMediaCache?: Record<string, { mimeType: string; base64: string }>
): string | undefined {
  if (!relativeOrUri) return relativeOrUri;
  if (relativeOrUri.startsWith('http://') || relativeOrUri.startsWith('https://')) {
    return relativeOrUri;
  }

  // On Web (or if inline web media data URI was embedded for browser cross-portability)
  const cleanRel = relativeOrUri.replace(/\\/g, '/').replace(/^\/+/, '');
  if (webMediaCache && webMediaCache[cleanRel]) {
    const entry = webMediaCache[cleanRel];
    return `data:${entry.mimeType};base64,${entry.base64}`;
  }

  if (relativeOrUri.startsWith('data:')) {
    return relativeOrUri;
  }

  // Extract relative portion if source contained an old device prefix before `AgendaX/`
  let portableRel = cleanRel;
  const idx = cleanRel.indexOf('AgendaX/');
  if (idx >= 0) {
    portableRel = cleanRel.slice(idx + 'AgendaX/'.length);
  } else if (!portableRel.startsWith('media/') && !portableRel.startsWith('documents/')) {
    return relativeOrUri;
  }

  return FileStorage.resolveUri(portableRel);
}

/**
 * Rewrites all file/media references inside an imported workspace snapshot so that
 * zero dead paths pointing to another device remain.
 */
export function rewriteSnapshotMediaReferences(
  snapshot: CompleteWorkspaceSnapshot,
  pathMap: Map<string, string>,
  webMediaCache?: Record<string, { mimeType: string; base64: string }>
): CompleteWorkspaceSnapshot {
  const resolveRef = (raw?: string): string | undefined => {
    if (!raw) return raw;
    if (pathMap.has(raw)) {
      const mapped = pathMap.get(raw)!;
      return migrateRelativePathToDeviceUri(mapped, webMediaCache);
    }
    return migrateRelativePathToDeviceUri(raw, webMediaCache);
  };

  const cloned: CompleteWorkspaceSnapshot = {
    ...snapshot,
    user: snapshot.user
      ? { ...snapshot.user, avatarUri: resolveRef(snapshot.user.avatarUri) }
      : null,
    tasks: (snapshot.tasks || []).map((t) => ({
      ...t,
      mediaUri: resolveRef(t.mediaUri),
      notificationId: undefined,
    })),
    events: (snapshot.events || []).map((e) => ({
      ...e,
      imageUri: resolveRef(e.imageUri),
      notificationId: undefined,
    })),
    expenses: (snapshot.expenses || []).map((exp) => ({
      ...exp,
      receiptUri: resolveRef(exp.receiptUri),
    })),
    subscriptions: (snapshot.subscriptions || []).map((sub) => ({
      ...sub,
      customIconUri: resolveRef(sub.customIconUri),
      notificationId: undefined,
    })),
    urls: (snapshot.urls || []).map((u) => ({
      ...u,
      previewImageUri: resolveRef(u.previewImageUri),
    })),
    notes: (snapshot.notes || []).map((n) => ({
      ...n,
      attachments: Array.isArray(n.attachments)
        ? n.attachments.map((att: any) => ({
            ...att,
            uri: resolveRef(att.uri) || att.uri,
          }))
        : n.attachments,
    })),
    attachments: (snapshot.attachments || []).map((a) => {
      const mappedRel = pathMap.get(a.relativePath) || a.relativePath;
      return {
        ...a,
        relativePath: mappedRel?.startsWith('media/') || mappedRel?.startsWith('documents/')
          ? mappedRel
          : a.relativePath,
      };
    }),
  };

  return cloned;
}
