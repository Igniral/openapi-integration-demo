/**
 * DemoList.tsx — List and delete (GET + DELETE)
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { getApiErrorMessage } from '../api/config';
import { useReadOnly } from '../context/ReadOnlyContext';
import { DemoItem, demoService } from '../services/demoService';

function formatDate(iso?: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const DemoList: React.FC = () => {
  const { readOnly, markReadOnlyFromError } = useReadOnly();
  const [items, setItems] = useState<DemoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleApiError = useCallback(
    (err: unknown) => {
      markReadOnlyFromError(err);
      setError(getApiErrorMessage(err));
    },
    [markReadOnlyFromError],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await demoService.getAll());
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [handleApiError]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: string, value: string) => {
    if (readOnly) return;
    if (!window.confirm(`Delete "${value}"?`)) return;
    setDeletingId(id);
    try {
      await demoService.remove(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      handleApiError(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div className="page-intro">
          <span className="page-eyebrow">Workspace</span>
          <h1 className="heading-xl">Demo records</h1>
          <p className="text-muted" style={{ marginTop: '0.5rem' }}>
            Manage your demo data connected to the Igniral API.
          </p>
        </div>
        {!readOnly && (
          <Link to="/demo/new" className="btn btn-primary">
            <Plus size={18} />
            New record
          </Link>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-center">
          <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)' }} />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">
            <Sparkles size={24} />
          </div>
          <h2 className="heading-md" style={{ marginBottom: '0.5rem' }}>No records yet</h2>
          <p>
            {readOnly
              ? 'Read-only mode is active — creating records is disabled.'
              : 'Create your first demo record to get started.'}
          </p>
          {!readOnly && (
            <Link to="/demo/new" className="btn btn-primary" style={{ marginTop: '1.25rem' }}>
              <Plus size={18} />
              Create record
            </Link>
          )}
        </div>
      ) : (
        <div className="demo-list">
          {items.map((item) => (
            <div key={item.id} className="glass-panel demo-item">
              <div className="demo-item-content">
                <div className="demo-item-value">{item.value}</div>
                <div className="demo-item-meta">
                  {item.createdAt && (
                    <span className="meta-badge">
                      <Clock size={12} />
                      {formatDate(item.createdAt)}
                    </span>
                  )}
                  {item.updatedAt && item.updatedAt !== item.createdAt && (
                    <span className="meta-badge">Updated {formatDate(item.updatedAt)}</span>
                  )}
                </div>
              </div>
              <div className="demo-actions">
                <Link to={`/demo/${item.id}`} className="btn btn-secondary">
                  {readOnly ? 'View' : 'Edit'}
                </Link>
                {!readOnly && (
                  <button
                    type="button"
                    className="btn btn-danger btn-icon"
                    disabled={deletingId === item.id}
                    aria-label="Delete record"
                    onClick={() => void handleDelete(item.id, item.value)}
                  >
                    {deletingId === item.id ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DemoList;
