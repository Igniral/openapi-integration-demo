/**
 * FilePreview.tsx — Authenticated image/file preview
 */
import React, { useEffect, useState } from 'react';
import { Eye, FileText, Loader2 } from 'lucide-react';
import {
  fetchFileBlobUrl,
  FileItem,
  isImageFile,
  revokeBlobUrl,
} from '../services/filesService';

interface FilePreviewProps {
  item: FileItem;
  variant?: 'thumbnail' | 'full';
  className?: string;
}

const FilePreview: React.FC<FilePreviewProps> = ({
  item,
  variant = 'thumbnail',
  className = '',
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [contentType, setContentType] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);

    void fetchFileBlobUrl(item).then((result) => {
      if (cancelled) {
        if (result) revokeBlobUrl(result.blobUrl);
        return;
      }
      if (result) {
        setBlobUrl(result.blobUrl);
        setContentType(result.contentType);
        setFailed(false);
      } else {
        setFailed(true);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
      setBlobUrl((prev) => {
        revokeBlobUrl(prev);
        return null;
      });
    };
  }, [item.id, item.url, item.filename]);

  if (loading) {
    return (
      <div className={`file-preview file-preview-${variant} file-preview-loading ${className}`}>
        <Loader2 size={variant === 'full' ? 28 : 18} className="spin" />
      </div>
    );
  }

  if (failed || !blobUrl) {
    return (
      <div className={`file-preview file-preview-${variant} file-preview-fallback ${className}`}>
        <FileText size={variant === 'full' ? 32 : 20} />
      </div>
    );
  }

  const showImage = isImageFile({ ...item, contentType }) || contentType.startsWith('image/');

  if (showImage) {
    return (
      <img
        src={blobUrl}
        alt={item.filename ?? 'File preview'}
        className={`file-preview file-preview-${variant} file-preview-image ${className}`}
      />
    );
  }

  return (
    <div className={`file-preview file-preview-${variant} file-preview-fallback ${className}`}>
      <Eye size={variant === 'full' ? 28 : 18} />
      <span className="text-subtle" style={{ fontSize: '0.75rem' }}>Preview unavailable</span>
    </div>
  );
};

export default FilePreview;
