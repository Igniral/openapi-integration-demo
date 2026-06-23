/**
 * filesService.ts — File upload service for /api/files
 *
 * Performance notes:
 * - Previews use presigned GCS URLs directly in <img> (no proxy, no blob).
 * - /api/file-content/{id} is only used for programmatic download (dev).
 * - Storage URLs are cached per file id; in-flight requests are deduplicated.
 */
import { deleteApi, fetchApi, uploadFormApi } from '../api/config';

const APP_HOST =
  import.meta.env.VITE_IGNIRAL_APP_URL || 'https://your-app-xxxx.igniral.io';

/** Dev middleware — server-side fetch of Igniral file bytes (see vite.config.ts). */
const FILE_CONTENT_BASE = '/api/file-content';
const FILE_RESOLVE_BASE = '/api/file-resolve';

export interface FileItem {
  id?: string;
  url?: string;
  size?: number;
  filename?: string;
  contentType?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PreviewSource {
  src: string;
  contentType: string;
  /** When true, call revokeBlobUrl(src) on unmount. */
  isBlob: boolean;
}

const storageUrlCache = new Map<string, string>();
const resolveInflight = new Map<string, Promise<string | null>>();
const fileContentInflight = new Map<string, Promise<{ blob: Blob; contentType: string } | null>>();

function cacheStorageUrl(id: string, url: string): void {
  storageUrlCache.set(id, url);
}

function normalizeFileItem(raw: unknown): FileItem {
  const obj = raw as Record<string, unknown>;
  return {
    id: (obj.id ?? obj.fileId) as string | undefined,
    url: (obj.url ?? obj.fileUrl ?? obj.downloadUrl ?? obj.href ?? obj.path) as string | undefined,
    filename: (obj.filename ?? obj.fileName ?? obj.name ?? obj.originalFilename) as string | undefined,
    size: Number(obj.size ?? obj.fileSize ?? 0) || undefined,
    contentType: (obj.contentType ?? obj.mimeType ?? obj.content_type ?? obj.type) as string | undefined,
    createdAt: obj.createdAt as string | undefined,
    updatedAt: obj.updatedAt as string | undefined,
  };
}

function findStorageUrl(value: unknown): string | null {
  if (typeof value === 'string' && isPublicStorageUrl(value)) return value;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = findStorageUrl(entry);
      if (found) return found;
    }
    return null;
  }
  if (value && typeof value === 'object') {
    for (const entry of Object.values(value)) {
      const found = findStorageUrl(entry);
      if (found) return found;
    }
  }
  return null;
}

/** Maps API response to FileItem and extracts presigned storage URLs when present. */
function mapFileRecord(raw: unknown): FileItem {
  const item = normalizeFileItem(raw);
  const storageUrl = findStorageUrl(raw);
  if (storageUrl) {
    if (item.id) cacheStorageUrl(item.id, storageUrl);
    return { ...item, url: storageUrl };
  }
  return item;
}

function toArray(response: unknown): FileItem[] {
  let list: unknown[] = [];
  if (Array.isArray(response)) list = response;
  else {
    const obj = response as { content?: unknown[]; data?: unknown[] };
    if (obj?.content && Array.isArray(obj.content)) list = obj.content;
    else if (obj?.data && Array.isArray(obj.data)) list = obj.data;
  }
  return list.map(mapFileRecord);
}

function toFormData(file: File): FormData {
  const formData = new FormData();
  formData.append('file', file);
  return formData;
}

function isAbsoluteHttpUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

function isIgniralAppUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    const appOrigin = new URL(APP_HOST).origin;
    return parsed.origin === appOrigin || parsed.hostname.endsWith('.igniral.io');
  } catch {
    return url.startsWith('/api/');
  }
}

/** Presigned object-storage URLs (GCS, S3, Azure Blob, etc.). */
export function isPublicStorageUrl(url: string): boolean {
  if (!isAbsoluteHttpUrl(url)) return false;
  if (isIgniralAppUrl(url)) return false;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('storage.googleapis.com') || host.includes('googleapis.com')) return true;
    if (host.includes('amazonaws.com') || host.includes('cloudfront.net')) return true;
    if (host.includes('blob.core.windows.net')) return true;
    if (parsed.search.length > 0) return true;
  } catch {
    return false;
  }

  return false;
}

/** GCS URLs signed for attachment often fail in <img>; use blob proxy instead. */
function isInlineFriendlyStorageUrl(url: string): boolean {
  if (!isPublicStorageUrl(url)) return false;
  const lower = url.toLowerCase();
  return !lower.includes('response-content-disposition=attachment');
}

function getAuthHeaders(accept = '*/*'): Record<string, string> {
  const token = localStorage.getItem('igniral_token');
  return {
    Accept: accept,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function inferContentTypeFromFilename(filename?: string): string {
  const name = filename?.toLowerCase() ?? '';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
}

function inferContentType(contentType: string, item: FileItem, blob: Blob): string {
  const fromHeader = contentType.split(';')[0]?.trim();
  if (fromHeader && fromHeader !== 'application/octet-stream') return fromHeader;
  if (item.contentType) return item.contentType;
  if (blob.type) return blob.type;
  return inferContentTypeFromFilename(item.filename);
}

/** Dev-only: reads redirect Location from Igniral without downloading bytes. */
async function resolveStorageUrlFromRedirect(id: string): Promise<string | null> {
  if (!import.meta.env.DEV) return null;

  try {
    const response = await fetch(`${FILE_RESOLVE_BASE}/${id}`, {
      headers: getAuthHeaders('application/json'),
      credentials: 'omit',
    });
    if (!response.ok) return null;

    const data = (await response.json()) as { url?: string };
    if (data.url && isPublicStorageUrl(data.url)) {
      cacheStorageUrl(id, data.url);
      return data.url;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Resolves the presigned GCS/S3 URL for a file (cached, deduplicated).
 * Only calls GET /files/{id} when the URL is not already known.
 */
export async function resolveStorageUrl(item: FileItem): Promise<string | null> {
  if (item.url && isPublicStorageUrl(item.url)) {
    if (item.id) cacheStorageUrl(item.id, item.url);
    return item.url;
  }

  if (!item.id) return null;

  const cached = storageUrlCache.get(item.id);
  if (cached) return cached;

  const inflight = resolveInflight.get(item.id);
  if (inflight) return inflight;

  const promise = (async (): Promise<string | null> => {
    try {
      const data = await fetchApi(`/files/${item.id}`);
      const mapped = mapFileRecord(data);
      if (mapped.url && isPublicStorageUrl(mapped.url)) {
        return mapped.url;
      }
    } catch {
      // metadata unavailable
    }

    return resolveStorageUrlFromRedirect(item.id!);
  })();

  resolveInflight.set(item.id, promise);
  try {
    return await promise;
  } finally {
    resolveInflight.delete(item.id);
  }
}

/**
 * Fetches file bytes via dev server middleware (preview fallback + download).
 * In-flight requests for the same id are deduplicated; callers create their own blob URLs.
 */
async function fetchFileContentBlob(
  item: FileItem,
): Promise<{ blob: Blob; contentType: string } | null> {
  if (!item.id || !import.meta.env.DEV) return null;

  const inflight = fileContentInflight.get(item.id);
  if (inflight) return inflight;

  const promise = (async (): Promise<{ blob: Blob; contentType: string } | null> => {
    try {
      const response = await fetch(`${FILE_CONTENT_BASE}/${item.id}`, {
        headers: getAuthHeaders(),
        credentials: 'omit',
      });
      if (!response.ok) return null;

      const headerType = response.headers.get('content-type') ?? '';
      const blob = await response.blob();
      if (blob.size === 0) return null;

      const resolvedType = inferContentType(headerType, item, blob);
      const typedBlob = blob.type ? blob : new Blob([blob], { type: resolvedType });

      return {
        blob: typedBlob,
        contentType: resolvedType,
      };
    } catch {
      return null;
    }
  })();

  fileContentInflight.set(item.id, promise);
  try {
    return await promise;
  } finally {
    fileContentInflight.delete(item.id);
  }
}

function blobToObjectUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

/**
 * Returns a preview source.
 * Direct GCS URL when inline-friendly; otherwise blob via /api/file-content (dev).
 */
export async function getPreviewSource(item: FileItem): Promise<PreviewSource | null> {
  if (item.url?.startsWith('data:')) {
    return {
      src: item.url,
      contentType:
        item.contentType ??
        item.url.split(';')[0].replace('data:', '') ??
        'application/octet-stream',
      isBlob: false,
    };
  }

  const storageUrl = await resolveStorageUrl(item);

  if (storageUrl && isInlineFriendlyStorageUrl(storageUrl)) {
    return {
      src: storageUrl,
      contentType: item.contentType ?? inferContentTypeFromFilename(item.filename),
      isBlob: false,
    };
  }

  const blobResult = await fetchFileContentBlob(item);
  if (blobResult) {
    return {
      src: blobToObjectUrl(blobResult.blob),
      contentType: blobResult.contentType,
      isBlob: true,
    };
  }

  if (storageUrl) {
    return {
      src: storageUrl,
      contentType: item.contentType ?? inferContentTypeFromFilename(item.filename),
      isBlob: false,
    };
  }

  return null;
}

/** Fallback when a direct storage URL fails to render in <img>. */
export async function fetchPreviewBlobFallback(item: FileItem): Promise<PreviewSource | null> {
  const blobResult = await fetchFileContentBlob(item);
  if (!blobResult) return null;
  return {
    src: blobToObjectUrl(blobResult.blob),
    contentType: blobResult.contentType,
    isBlob: true,
  };
}

/** @deprecated Use getPreviewSource — kept for compatibility. */
export async function fetchFileBlobUrl(
  item: FileItem,
): Promise<{ blobUrl: string; contentType: string } | null> {
  const source = await getPreviewSource(item);
  if (!source) return null;
  return { blobUrl: source.src, contentType: source.contentType };
}

function triggerBrowserDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** True when the MIME type indicates an image suitable for inline preview. */
export function isImageContentType(contentType?: string): boolean {
  return !!contentType?.toLowerCase().startsWith('image/');
}

/** True when content type or filename extension indicates an image file. */
export function isImageFile(item: FileItem): boolean {
  if (isImageContentType(item.contentType)) return true;
  const name = item.filename?.toLowerCase() ?? '';
  return /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/.test(name);
}

/**
 * filesService — CRUD and download helpers for /api/files.
 * Upload uses multipart FormData; previews prefer direct presigned storage URLs.
 */
export const filesService = {
  /** GET /api/files — list all files. Optional RSQL query filter. */
  getAll: async (query?: string): Promise<FileItem[]> => {
    const endpoint = query ? `/files?query=${encodeURIComponent(query)}` : '/files';
    const response = await fetchApi(endpoint);
    return toArray(response);
  },

  /** GET /api/files/:id — returns undefined on 404. */
  getById: async (id: string): Promise<FileItem | undefined> => {
    try {
      const data = await fetchApi(`/files/${id}`);
      return mapFileRecord(data);
    } catch {
      return undefined;
    }
  },

  /** POST /api/files — multipart upload with a single file field. */
  upload: async (file: File): Promise<FileItem> => {
    const data = await uploadFormApi('/files', toFormData(file), 'POST');
    return mapFileRecord(data);
  },

  /** PUT /api/files/:id — replace existing file content via multipart upload. */
  replace: async (id: string, file: File): Promise<FileItem> => {
    const data = await uploadFormApi(`/files/${id}`, toFormData(file), 'PUT');
    return mapFileRecord(data);
  },

  /** DELETE /api/files/:id — removes file and clears cached storage URL. */
  remove: async (id: string): Promise<void> => {
    await deleteApi(`/files/${id}`);
    storageUrlCache.delete(id);
  },

  /** Opens file in a new tab using presigned URL or dev blob proxy. */
  openInNewTab: async (item: FileItem): Promise<void> => {
    const storageUrl = await resolveStorageUrl(item);
    if (storageUrl) {
      window.open(storageUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const blobResult = await fetchFileContentBlob(item);
    if (blobResult) {
      const blobUrl = blobToObjectUrl(blobResult.blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => revokeBlobUrl(blobUrl), 60_000);
      return;
    }

    throw new Error('Could not load file. The download URL may be unavailable.');
  },

  /** Triggers browser download with original filename when available. */
  download: async (item: FileItem): Promise<void> => {
    const filename = item.filename ?? 'download';

    const storageUrl = await resolveStorageUrl(item);
    if (storageUrl) {
      triggerBrowserDownload(storageUrl, filename);
      return;
    }

    const blobResult = await fetchFileContentBlob(item);
    if (blobResult) {
      const blobUrl = blobToObjectUrl(blobResult.blob);
      triggerBrowserDownload(blobUrl, filename);
      setTimeout(() => revokeBlobUrl(blobUrl), 1000);
      return;
    }

    throw new Error('Could not download file. Try opening it from the list again.');
  },
};

/**
 * Formats byte size for display (B, KB, MB, GB).
 * @param bytes - File size in bytes, or undefined
 * @returns Human-readable size string
 */
export function formatFileSize(bytes?: number): string {
  if (bytes == null || bytes === 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Revokes a blob: URL created for preview or download. Safe to call with null. */
export function revokeBlobUrl(url: string | null | undefined): void {
  if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
}
