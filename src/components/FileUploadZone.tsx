/**
 * FileUploadZone.tsx — Drag-and-drop file picker
 */
import React, { useRef, useState } from 'react';
import { FileUp, Loader2, X } from 'lucide-react';

interface FileUploadZoneProps {
  onUpload: (file: File) => void | Promise<void>;
  loading?: boolean;
  accept?: string;
  maxSizeMb?: number;
}

const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onUpload,
  loading = false,
  accept,
  maxSizeMb = 25,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selected, setSelected] = useState<File | null>(null);
  const [error, setError] = useState('');

  const validate = (file: File): string | null => {
    if (file.size > maxSizeMb * 1024 * 1024) {
      return `File exceeds ${maxSizeMb} MB limit`;
    }
    return null;
  };

  const pickFile = (file: File) => {
    const validationError = validate(file);
    if (validationError) {
      setError(validationError);
      setSelected(null);
      return;
    }
    setError('');
    setSelected(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) pickFile(file);
  };

  const handleSubmit = async () => {
    if (!selected || loading) return;
    await onUpload(selected);
  };

  const clearSelection = () => {
    setSelected(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="glass-panel form-card">
      <div className="form-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
          <FileUp size={18} style={{ color: 'var(--accent-tertiary)' }} />
          <h2 className="heading-md">Upload file</h2>
        </div>
        <p className="text-subtle">
          Drag and drop a file or browse from your device. Max {maxSizeMb} MB.
        </p>
      </div>

      <div
        className={`upload-zone${dragOver ? ' upload-zone-active' : ''}${selected ? ' upload-zone-selected' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !loading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
      >
        <input
          ref={inputRef}
          type="file"
          className="upload-input-hidden"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) pickFile(file);
          }}
        />

        {!selected ? (
          <>
            <div className="upload-zone-icon">
              <FileUp size={28} />
            </div>
            <p className="upload-zone-title">Drop your file here</p>
            <p className="upload-zone-hint">or click to browse</p>
          </>
        ) : (
          <div className="upload-selected">
            <div className="upload-selected-info">
              <p className="upload-selected-name">{selected.name}</p>
              <p className="upload-selected-meta">
                {(selected.size / 1024).toFixed(1)} KB · {selected.type || 'Unknown type'}
              </p>
            </div>
            {!loading && (
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                aria-label="Remove file"
                onClick={(e) => { e.stopPropagation(); clearSelection(); }}
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {error && <div className="alert alert-error" style={{ marginTop: '1rem', marginBottom: 0 }}>{error}</div>}

      <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: '1.25rem', width: '100%' }}
        disabled={!selected || loading}
        onClick={() => void handleSubmit()}
      >
        {loading ? <Loader2 size={18} className="spin" /> : <FileUp size={18} />}
        {loading ? 'Uploading...' : 'Upload file'}
      </button>
    </div>
  );
};

export default FileUploadZone;
