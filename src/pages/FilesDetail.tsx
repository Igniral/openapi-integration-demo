/**
 * FilesDetail.tsx — View file with image preview
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Loader2, Trash2 } from 'lucide-react';
import { getApiErrorMessage } from '../api/config';
import FilePreview from '../components/FilePreview';
import { useReadOnly } from '../context/ReadOnlyContext';
import {
  FileItem,
  filesService,
  formatFileSize,
  isImageFile,
} from '../services/filesService';

const FilesDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { readOnly, markReadOnlyFromError } = useReadOnly();
  const [item, setItem] = useState<FileItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const handleApiError = useCallback(
    (err: unknown) => {
      markReadOnlyFromError(err);
      setError(getApiErrorMessage(err));
    },
    [markReadOnlyFromError],
  );

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    void filesService.getById(id).then((data) => {
      if (!data) {
        setError('File not found');
        setItem(null);
      } else {
        setItem(data);
      }
      setLoading(false);
    }).catch((err) => {
      handleApiError(err);
      setLoading(false);
    });
  }, [id, handleApiError]);

  const handleDownload = async () => {
    if (!item) return;
    setDownloading(true);
    setError('');
    try {
      await filesService.download(item);
    } catch (err) {
      handleApiError(err);
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !item || readOnly) return;
    if (!window.confirm(`Delete "${item.filename ?? 'this file'}"?`)) return;
    setDeleting(true);
    try {
      await filesService.remove(id);
      navigate('/files');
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
        <div className="alert alert-error">{error || 'File not found'}</div>
        <Link to="/files" className="btn btn-secondary">Back to files</Link>
      </div>
    );
  }

  const name = item.filename ?? 'Untitled file';
  const isImage = isImageFile(item);

  return (
    <div className="animate-fade">
      <div className="page-header">
        <Link to="/files" className="btn btn-ghost">
          <ArrowLeft size={16} />
          Back
        </Link>
        <div className="page-header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => void handleDownload()} disabled={downloading}>
            {downloading ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
            Download
          </button>
          {!readOnly && id && (
            <button type="button" className="btn btn-danger" onClick={() => void handleDelete()} disabled={deleting}>
              {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="page-intro" style={{ marginBottom: '1.5rem' }}>
        <span className="page-eyebrow">File</span>
        <h1 className="heading-xl" style={{ wordBreak: 'break-word' }}>{name}</h1>
        <div className="file-item-meta" style={{ marginTop: '0.75rem' }}>
          <span className="meta-badge">{formatFileSize(item.size)}</span>
          {item.contentType && <span className="meta-badge">{item.contentType}</span>}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className={`glass-panel file-view-panel${isImage ? ' file-view-panel-image' : ''}`}>
        <FilePreview item={item} variant="full" />
      </div>
    </div>
  );
};

export default FilesDetail;
