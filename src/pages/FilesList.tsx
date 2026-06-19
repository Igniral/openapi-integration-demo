/**
 * FilesList.tsx — List uploaded files (GET + DELETE)
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Eye, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { getApiErrorMessage } from '../api/config';
import FilePreview from '../components/FilePreview';
import { useReadOnly } from '../context/ReadOnlyContext';
import {
  FileItem,
  filesService,
  formatFileSize,
  isImageFile,
} from '../services/filesService';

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

const FilesList: React.FC = () => {
  const { readOnly, markReadOnlyFromError } = useReadOnly();
  const [items, setItems] = useState<FileItem[]>([]);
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
      setItems(await filesService.getAll());
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [handleApiError]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: string, filename: string) => {
    if (readOnly || !id) return;
    if (!window.confirm(`Delete "${filename}"?`)) return;
    setDeletingId(id);
    try {
      await filesService.remove(id);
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
          <span className="page-eyebrow">Storage</span>
          <h1 className="heading-xl">Files</h1>
          <p className="text-muted" style={{ marginTop: '0.5rem' }}>
            Upload and manage files via the Igniral API.
          </p>
        </div>
        {!readOnly && (
          <Link to="/files/upload" className="btn btn-primary">
            <Upload size={18} />
            Upload file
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
            <FileText size={24} />
          </div>
          <h2 className="heading-md" style={{ marginBottom: '0.5rem' }}>No files yet</h2>
          <p>
            {readOnly
              ? 'Read-only mode is active — uploads are disabled.'
              : 'Upload your first file to get started.'}
          </p>
          {!readOnly && (
            <Link to="/files/upload" className="btn btn-primary" style={{ marginTop: '1.25rem' }}>
              <Upload size={18} />
              Upload file
            </Link>
          )}
        </div>
      ) : (
        <div className="file-grid">
          {items.map((item, index) => {
            const key = item.id ?? item.url ?? String(index);
            const name = item.filename ?? 'Untitled file';
            const viewPath = item.id ? `/files/${item.id}` : null;

            return (
              <div key={key} className="glass-panel file-card">
                <div className="file-card-preview">
                  {isImageFile(item) ? (
                    <FilePreview item={item} variant="thumbnail" />
                  ) : (
                    <div className="file-preview file-preview-thumbnail file-preview-fallback">
                      <FileText size={28} />
                    </div>
                  )}
                </div>

                <div className="file-card-body">
                  <div className="file-item-name" title={name}>{name}</div>
                  <div className="file-item-meta">
                    <span className="meta-badge">{formatFileSize(item.size)}</span>
                    {item.contentType && (
                      <span className="meta-badge">{item.contentType}</span>
                    )}
                    {item.createdAt && (
                      <span className="meta-badge">
                        <Clock size={12} />
                        {formatDate(item.createdAt)}
                      </span>
                    )}
                  </div>

                  <div className="file-card-actions">
                    {viewPath ? (
                      <Link to={viewPath} className="btn btn-secondary" style={{ flex: 1 }}>
                        <Eye size={16} />
                        View
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ flex: 1 }}
                        onClick={() => void filesService.openInNewTab(item).catch(handleApiError)}
                      >
                        <Eye size={16} />
                        View
                      </button>
                    )}
                    {!readOnly && item.id && (
                      <button
                        type="button"
                        className="btn btn-danger btn-icon"
                        aria-label="Delete file"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item.id!, name)}
                      >
                        {deletingId === item.id ? (
                          <Loader2 size={16} className="spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FilesList;
