/**
 * ═══════════════════════════════════════════════════════════════════════════
 * corpusService.ts — Capa de servicio CRUD para el recurso /corpus
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Consumir la APP API de Igniral
 *
 * Igniral genera endpoints REST automáticamente desde tu Schema Builder.
 * Este demo usa el recurso `corpus` del backend storyhub-v2:
 *
 *   GET    /api/corpus       → listar todos
 *   GET    /api/corpus/:id   → obtener uno
 *   POST   /api/corpus       → crear
 *   PUT    /api/corpus/:id   → actualizar
 *   DELETE /api/corpus/:id   → eliminar (204 No Content)
 *
 * PATRÓN RECOMENDADO para tu proyecto:
 *   1. Define una interface TypeScript que refleje tu schema Igniral
 *   2. Crea un service por recurso (usersService, productsService, etc.)
 *   3. Usa fetchApi/postApi/putApi/deleteApi de config.ts
 *
 * RESPUESTAS Igniral: pueden venir como array plano, { content: [] } o { data: [] }.
 * La función toArray() normaliza esto — cópiala a tus otros services.
 */
import { fetchApi, postApi, putApi, deleteApi } from '../api/config';

/**
 * Shape del recurso `corpus` según el schema en Igniral.
 * El campo `id` lo genera Igniral automáticamente al crear.
 */
export interface CorpusItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

/**
 * Normaliza respuestas de listado Igniral a un array tipado.
 *
 * Igniral no garantiza un único formato de respuesta en listados;
 * esta función hace tu frontend resiliente a variantes del API.
 *
 * @param response - JSON crudo de GET /corpus
 * @returns        - Array de items, o [] si no reconoce el formato
 */
function toArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response;
  const obj = response as { content?: T[]; data?: T[] };
  if (obj?.content && Array.isArray(obj.content)) return obj.content;
  if (obj?.data && Array.isArray(obj.data)) return obj.data;
  return [];
}

/**
 * Servicio CRUD completo para /corpus.
 * Replica este objeto por cada recurso de tu aplicación Igniral.
 */
export const corpusService = {
  /**
   * Lista todos los registros de corpus del tenant autenticado.
   * Igniral: GET /api/corpus — requiere Bearer token
   */
  getAll: async (): Promise<CorpusItem[]> => {
    const response = await fetchApi('/corpus');
    return toArray<CorpusItem>(response);
  },

  /**
   * Obtiene un registro por ID.
   * Igniral: GET /api/corpus/:id
   * Retorna undefined si no existe (404) en lugar de lanzar error.
   */
  getById: async (id: string): Promise<CorpusItem | undefined> => {
    try {
      return await fetchApi(`/corpus/${id}`);
    } catch {
      return undefined;
    }
  },

  /**
   * Crea un nuevo registro.
   * Igniral: POST /api/corpus — body debe cumplir el schema (campos required)
   *
   * @param item - Datos sin `id` (Igniral lo asigna) o con id si lo envías explícitamente
   */
  create: async (item: Omit<CorpusItem, 'id'>): Promise<CorpusItem> => {
    return postApi('/corpus', {
      ...item,
      createdAt: item.createdAt || new Date().toISOString(),
    });
  },

  /**
   * Actualiza campos de un registro existente.
   * Igniral: PUT /api/corpus/:id — envía solo los campos a modificar (patch parcial)
   */
  update: async (id: string, patch: Partial<CorpusItem>): Promise<CorpusItem> => {
    return putApi(`/corpus/${id}`, patch);
  },

  /**
   * Elimina un registro permanentemente.
   * Igniral: DELETE /api/corpus/:id — responde 204 sin body
   */
  remove: async (id: string): Promise<void> => {
    await deleteApi(`/corpus/${id}`);
  },
};
