/**
 * ═══════════════════════════════════════════════════════════════════════════
 * CorpusDetail.tsx — Lectura, edición (PUT) y eliminación (DELETE)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Operaciones sobre un recurso por ID
 *
 *   GET    /api/corpus/:id  → carga inicial (useParams id de la URL)
 *   PUT    /api/corpus/:id  → guardar cambios del formulario
 *   DELETE /api/corpus/:id  → botón eliminar → vuelve al listado
 *
 * useParams<{ id: string }>() extrae el :id de la ruta definida en App.tsx.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Trash2 } from 'lucide-react';
import CorpusForm from '../components/CorpusForm';
import { CorpusItem, corpusService } from '../services/corpusService';

const CorpusDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<CorpusItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  /** Fetch del registro individual desde Igniral al montar o cambiar :id */
  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await corpusService.getById(id);
      if (!data) {
        setError('Registro no encontrado');
        return;
      }
      setItem(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * Actualiza el registro en Igniral via PUT.
   * Solo enviamos title/body — Igniral mergea con el registro existente.
   */
  const handleUpdate = async (values: { title: string; body: string }) => {
    if (!id) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await corpusService.update(id, values);
      setItem(updated);
      setSuccess('Guardado correctamente');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  /** DELETE y navegación de vuelta al listado */
  const handleDelete = async () => {
    if (!id || !item) return;
    if (!window.confirm(`¿Eliminar "${item.title}"?`)) return;
    setDeleting(true);
    try {
      await corpusService.remove(id);
      navigate('/corpus');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
        <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="animate-fade">
        <div className="alert alert-error">{error || 'No encontrado'}</div>
        <Link to="/corpus" className="btn btn-secondary">Volver al listado</Link>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <div className="page-header">
        <Link to="/corpus" className="btn btn-ghost">
          <ArrowLeft size={16} />
          Volver
        </Link>
        <button type="button" className="btn btn-danger" onClick={() => void handleDelete()} disabled={deleting}>
          {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
          Eliminar
        </button>
      </div>

      <h1 className="heading-xl" style={{ marginBottom: '0.5rem' }}>{item.title}</h1>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>
        ID: {item.id} · {new Date(item.createdAt).toLocaleString('es')}
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <CorpusForm
        initial={{ title: item.title, body: item.body }}
        submitLabel="Guardar cambios"
        loading={saving}
        onSubmit={handleUpdate}
      />
    </div>
  );
};

export default CorpusDetail;
