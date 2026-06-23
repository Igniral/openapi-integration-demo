/**
 * ═══════════════════════════════════════════════════════════════════════════
 * demoService.ts — CRUD service layer for /api/demo
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Consuming your Igniral App API
 *
 * Igniral generates REST endpoints from your Schema Builder.
 * This demo uses the `demo` resource (typical Igniral demo schema):
 *
 *   GET    /api/demo       → list all
 *   GET    /api/demo/:id   → get one
 *   POST   /api/demo       → create
 *   PUT    /api/demo/:id   → update
 *   DELETE /api/demo/:id   → delete (204 No Content)
 *
 * RECOMMENDED PATTERN for your project:
 *   1. Define a TypeScript interface matching your Igniral schema
 *   2. Create one service per resource
 *   3. Use fetchApi/postApi/putApi/deleteApi from config.ts
 */
import { fetchApi, postApi, putApi, deleteApi } from '../api/config';

/** Shape of the `demo` resource — align fields with your exported OpenAPI schema. */
export interface DemoItem {
  id: string;
  value: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Normalizes Igniral list responses to a typed array.
 * Igniral may return a plain array, { content: [] }, or { data: [] }.
 */
function toArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response;
  const obj = response as { content?: T[]; data?: T[] };
  if (obj?.content && Array.isArray(obj.content)) return obj.content;
  if (obj?.data && Array.isArray(obj.data)) return obj.data;
  return [];
}

export const demoService = {
  /** GET /api/demo — requires Bearer token. Optional RSQL `query` filter. */
  getAll: async (query?: string): Promise<DemoItem[]> => {
    const endpoint = query ? `/demo?query=${encodeURIComponent(query)}` : '/demo';
    const response = await fetchApi(endpoint);
    return toArray<DemoItem>(response);
  },

  /** GET /api/demo/:id — returns undefined on 404 instead of throwing. */
  getById: async (id: string): Promise<DemoItem | undefined> => {
    try {
      return await fetchApi(`/demo/${id}`);
    } catch {
      return undefined;
    }
  },

  /** POST /api/demo — body must include required fields: id (uuid) and value. */
  create: async (item: { value: string }): Promise<DemoItem> => {
    return postApi('/demo', {
      id: crypto.randomUUID(),
      value: item.value,
    });
  },

  /** PUT /api/demo/:id — send id and fields to update. */
  update: async (id: string, patch: Partial<Pick<DemoItem, 'value'>>): Promise<DemoItem> => {
    return putApi(`/demo/${id}`, { id, ...patch });
  },

  /** DELETE /api/demo/:id — responds 204 with no body. */
  remove: async (id: string): Promise<void> => {
    await deleteApi(`/demo/${id}`);
  },
};
