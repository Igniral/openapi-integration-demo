/**
 * filesService.ts — File upload service for /api/files
 *
 * Igniral stores files in GCS. GET /api/files/{id}/file redirects (302) to a
 * presigned storage URL. The browser cannot read that redirect Location header
 * (opaqueredirect) nor fetch GCS with CORS. In dev, /api/file-content/{id}
 * follows the redirect server-side and streams bytes back to the client.
 */
import { APP_API_BASE, deleteApi, fetchApi, uploadFormApi } from '../api/config';

const APP_HOST =
  import.meta.env.VITE_IGNIRAL_APP_URL || 'https://igniralconsumeapi-b69a268a.igniral.io';

/** Dev middleware — server-side fetch of Igniral file bytes (see vite.config.ts). */
const FILE_CONTENT_BASE = '/api/file-content';

export interface FileItem {
  id?: string;
  url?: string;
  size?: number;
  filename?: string;
  contentType?: string;
  createdAt?: string;
  updatedAt?: string;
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

function toArray(response: unknown): FileItem[] {
  let list: unknown[] = [];
  if (Array.isArray(response)) list = response;
  else {
    const obj = response as { content?: unknown[]; data?: unknown[] };
    if (obj?.content && Array.isArray(obj.content)) list = obj.content;
    else if (obj?.data && Array.isArray(obj.data)) list = obj.data;
  }
  return list.map(normalizeFileItem);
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

/** Presigned object-storage URLs (GCS, S3, etc.). */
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

/** Rewrites Igniral app URLs to the local dev proxy path. */
export function toProxiedAppUrl(url: string): string {
  if (url.startsWith('/api/app/')) return url;

  if (url.startsWith('data:') || url.startsWith('blob:')) return url;

  try {
    const parsed = new URL(url, window.location.origin);
    const appOrigin = new URL(APP_HOST).origin;
    if (parsed.origin === appOrigin || parsed.hostname.endsWith('.igniral.io')) {
      return `/api/app${parsed.pathname}${parsed.search}`;
    }
    return url;
  } catch {
    if (url.startsWith('/api/')) return `/api/app${url.slice(4)}`;
    if (url.startsWith('/')) return `${APP_API_BASE}${url}`;
    return `${APP_API_BASE}/${url}`;
  }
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

async function enrichFileItem(item: FileItem): Promise<FileItem> {
  if (item.url && isPublicStorageUrl(item.url)) return item;
  if (!item.id) return item;

  try {
    const detailed = await filesService.getById(item.id);
    return detailed ? { ...item, ...detailed } : item;
  } catch {
    return item;
  }
}

/**
 * Fetches file bytes via dev server middleware (follows GCS redirect server-side).
 * Requires restart of `npm run dev` after vite.config.ts changes.
 */
async function fetchFileContentBlob(
  item: FileItem,
): Promise<{ blobUrl: string; contentType: string } | null> {
  if (!item.id || !import.meta.env.DEV) return null;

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
      blobUrl: URL.createObjectURL(typedBlob),
      contentType: resolvedType,
    };
  } catch {
    return null;
  }
}

/**
 * Returns a presigned storage URL when present in metadata (for direct <img>/<a> use).
 */
export async function resolveStorageUrl(item: FileItem): Promise<string | null> {
  const enriched = await enrichFileItem(item);

  if (enriched.url && isPublicStorageUrl(enriched.url)) {
    return enriched.url;
  }

  return null;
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

/**
 * Returns a URL suitable for preview.
 * Prefers blob URL from dev file-content proxy; falls back to presigned GCS URL.
 */
export async function fetchFileBlobUrl(
  item: FileItem,
): Promise<{ blobUrl: string; contentType: string } | null> {
  if (item.url?.startsWith('data:')) {
    return {
      blobUrl: item.url,
      contentType:
        item.contentType ??
        item.url.split(';')[0].replace('data:', '') ??
        'application/octet-stream',
    };
  }

  const enriched = await enrichFileItem(item);

  const fromServer = await fetchFileContentBlob(enriched);
  if (fromServer) return fromServer;

  const storageUrl = await resolveStorageUrl(enriched);
  if (!storageUrl) return null;

  return {
    blobUrl: storageUrl,
    contentType: enriched.contentType ?? inferContentTypeFromFilename(enriched.filename),
  };
}

export function isImageContentType(contentType?: string): boolean {
  return !!contentType?.toLowerCase().startsWith('image/');
}

export function isImageFile(item: FileItem): boolean {
  if (isImageContentType(item.contentType)) return true;
  const name = item.filename?.toLowerCase() ?? '';
  return /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/.test(name);
}

export const filesService = {
  getAll: async (query?: string): Promise<FileItem[]> => {
    const endpoint = query ? `/files?query=${encodeURIComponent(query)}` : '/files';
    const response = await fetchApi(endpoint);
    return toArray(response);
  },

  getById: async (id: string): Promise<FileItem | undefined> => {
    try {
      const data = await fetchApi(`/files/${id}`);
      const item = normalizeFileItem(data);
      const storageUrl = findStorageUrl(data);
      if (storageUrl) return { ...item, url: storageUrl };
      return item;
    } catch {
      return undefined;
    }
  },

  upload: async (file: File): Promise<FileItem> => {
    const data = await uploadFormApi('/files', toFormData(file), 'POST');
    return normalizeFileItem(data);
  },

  replace: async (id: string, file: File): Promise<FileItem> => {
    const data = await uploadFormApi(`/files/${id}`, toFormData(file), 'PUT');
    return normalizeFileItem(data);
  },

  remove: async (id: string): Promise<void> => {
    await deleteApi(`/files/${id}`);
  },

  openInNewTab: async (item: FileItem): Promise<void> => {
    const blobResult = await fetchFileContentBlob(await enrichFileItem(item));
    if (blobResult) {
      window.open(blobResult.blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => revokeBlobUrl(blobResult.blobUrl), 60_000);
      return;
    }

    const storageUrl = await resolveStorageUrl(item);
    if (!storageUrl) {
      throw new Error('Could not load file. The download URL may be unavailable.');
    }
    window.open(storageUrl, '_blank', 'noopener,noreferrer');
  },

  download: async (item: FileItem): Promise<void> => {
    const filename = item.filename ?? 'download';
    const enriched = await enrichFileItem(item);

    const blobResult = await fetchFileContentBlob(enriched);
    if (blobResult) {
      triggerBrowserDownload(blobResult.blobUrl, filename);
      setTimeout(() => revokeBlobUrl(blobResult.blobUrl), 1000);
      return;
    }

    const storageUrl = await resolveStorageUrl(enriched);
    if (storageUrl) {
      triggerBrowserDownload(storageUrl, filename);
      return;
    }

    throw new Error('Could not download file. Try opening it from the list again.');
  },
};

export function formatFileSize(bytes?: number): string {
  if (bytes == null || bytes === 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function revokeBlobUrl(url: string | null | undefined): void {
  if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
}
