/**
 * FilesUpload.tsx — Upload files (POST multipart/form-data)
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getApiErrorMessage } from '../api/config';
import FileUploadZone from '../components/FileUploadZone';
import { useReadOnly } from '../context/ReadOnlyContext';
import { filesService } from '../services/filesService';

const FilesUpload: React.FC = () => {
  const navigate = useNavigate();
  const { readOnly, markReadOnlyFromError } = useReadOnly();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (readOnly) {
      navigate('/files', { replace: true });
    }
  }, [readOnly, navigate]);

  const handleUpload = async (file: File) => {
    if (readOnly) return;
    setLoading(true);
    setError('');
    try {
      await filesService.upload(file);
      navigate('/files');
    } catch (err) {
      markReadOnlyFromError(err);
      setError(getApiErrorMessage(err));
      setLoading(false);
    }
  };

  if (readOnly) return null;

  return (
    <div className="animate-fade">
      <Link to="/files" className="btn btn-ghost" style={{ marginBottom: '1.25rem' }}>
        <ArrowLeft size={16} />
        Back
      </Link>

      <div className="page-intro" style={{ marginBottom: '1.5rem' }}>
        <span className="page-eyebrow">Upload</span>
        <h1 className="heading-xl">Upload file</h1>
        <p className="text-muted" style={{ marginTop: '0.5rem' }}>
          Send a file to <code>/api/files</code> using multipart upload.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <FileUploadZone loading={loading} onUpload={handleUpload} />
    </div>
  );
};

export default FilesUpload;
