/**
 * ═══════════════════════════════════════════════════════════════════════════
 * CorpusList.tsx — Listado y eliminación (GET + DELETE)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Primera pantalla CRUD tras autenticarse
 *
 * Demuestra:
 *   - GET /api/corpus al montar (useEffect + corpusService.getAll)
 *   - DELETE /api/corpus/:id con confirmación del usuario
 *   - Manejo de estados: loading, error, empty state
 *
 * El token JWT se adjunta automáticamente en fetchApi (config.ts).
 * Si expiró, un 401 redirige a /login sin código extra aquí.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { CorpusItem, corpusService } from '../services/corpusService';

const CorpusList: React.FC = () => {
  const [items, setItems] = useState<CorpusItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  /** ID del item siendo eliminado — para spinner en botón correcto */
  const [deletingId, setDeletingId] = useState<string | null>(null);

  /** Carga listado desde Igniral — reutilizable para refresh manual si lo necesitas */
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await corpusService.getAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar corpus');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * Elimina registro en Igniral y actualiza UI optimistamente (filtra del state local).
   * Igniral responde 204 No Content — corpusService.remove no retorna body.
   */
  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`¿Eliminar "${title}"?`)) return;
    setDeletingId(id);
    try {
      await corpusService.remove(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="heading-xl">Corpus</h1>
          <p className="text-muted">CRUD demo contra <code>/api/corpus</code> en Igniral</p>
        </div>
        <Link to="/corpus/new" className="btn btn-primary">
          <Plus size={18} />
          Nuevo corpus
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)' }} />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel empty-state">
          <p>No hay registros. Crea el primero.</p>
          <Link to="/corpus/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Crear corpus
          </Link>
        </div>
      ) : (
        <div className="corpus-list">
          {items.map((item) => (
            <div key={item.id} className="glass-panel corpus-item">
              <div>
                <h3>{item.title}</h3>
                <p>{item.body.slice(0, 120)}{item.body.length > 120 ? '…' : ''}</p>
                <p style={{ fontSize: '0.75rem', marginTop: '0.35rem' }}>
                  {new Date(item.createdAt).toLocaleString('es')}
                </p>
              </div>
              <div className="corpus-actions">
                <Link to={`/corpus/${item.id}`} className="btn btn-secondary">Ver / Editar</Link>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={deletingId === item.id}
                  onClick={() => void handleDelete(item.id, item.title)}
                >
                  {deletingId === item.id ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CorpusList;
