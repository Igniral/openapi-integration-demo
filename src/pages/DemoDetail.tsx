/**
 * DemoDetail.tsx — Read, update (PUT), and delete (DELETE)
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Loader2, Trash2 } from 'lucide-react';
import { getApiErrorMessage } from '../api/config';
import DemoForm from '../components/DemoForm';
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

const DemoDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { readOnly, markReadOnlyFromError } = useReadOnly();
  const [item, setItem] = useState<DemoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleApiError = useCallback(
    (err: unknown) => {
      markReadOnlyFromError(err);
      setError(getApiErrorMessage(err));
    },
    [markReadOnlyFromError],
  );

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await demoService.getById(id);
      if (!data) {
        setError('Record not found');
        return;
      }
      setItem(data);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [id, handleApiError]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleUpdate = async (values: { value: string }) => {
    if (!id || readOnly) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await demoService.update(id, values);
      setItem(updated);
      setSuccess('Changes saved');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !item || readOnly) return;
    if (!window.confirm(`Delete "${item.value}"?`)) return;
    setDeleting(true);
    try {
      await demoService.remove(id);
      navigate('/demo');
    } catch (err) {
      handleApiError(err);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="animate-fade">
        <div className="alert alert-error">{error || 'Not found'}</div>
        <Link to="/demo" className="btn btn-secondary">Back to list</Link>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <div className="page-header">
        <Link to="/demo" className="btn btn-ghost">
          <ArrowLeft size={16} />
          Back
        </Link>
        <div className="page-header-actions">
          {!readOnly && (
            <button type="button" className="btn btn-danger" onClick={() => void handleDelete()} disabled={deleting}>
              {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="page-intro" style={{ marginBottom: '1.5rem' }}>
        <span className="page-eyebrow">{readOnly ? 'View record' : 'Edit record'}</span>
        {item.updatedAt && (
          <span className="meta-badge" style={{ marginTop: '0.25rem' }}>
            <Clock size={12} />
            Last updated {formatDate(item.updatedAt)}
          </span>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {readOnly ? (
        <div className="glass-panel readonly-display">
          <p className="text-subtle" style={{ marginBottom: '0.5rem' }}>Value</p>
          <p className="readonly-value">{item.value}</p>
          {item.createdAt && (
            <span className="meta-badge">
              <Clock size={12} />
              Created {formatDate(item.createdAt)}
            </span>
          )}
        </div>
      ) : (
        <DemoForm
          initial={{ value: item.value }}
          title="Edit record"
          description="Update the value below and save your changes."
          submitLabel="Save changes"
          loading={saving}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
};

export default DemoDetail;
