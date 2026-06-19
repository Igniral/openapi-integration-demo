/**
 * FilePreview.tsx — Image/file preview with blob fallback for attachment URLs
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, FileText, Loader2 } from 'lucide-react';
import {
  fetchPreviewBlobFallback,
  FileItem,
  getPreviewSource,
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
  const [src, setSrc] = useState<string | null>(null);
  const [contentType, setContentType] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const blobFallbackTried = useRef(false);

  useEffect(() => {
    let cancelled = false;
    blobFallbackTried.current = false;
    setLoading(true);
    setFailed(false);

    void getPreviewSource(item).then((result) => {
      if (cancelled) {
        if (result?.isBlob) revokeBlobUrl(result.src);
        return;
      }
      if (result) {
        setSrc(result.src);
        setContentType(result.contentType);
        setFailed(false);
      } else {
        setFailed(true);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
      setSrc((prev) => {
        revokeBlobUrl(prev);
        return null;
      });
    };
  }, [item.id, item.url, item.filename]);

  const handleImgError = useCallback(() => {
    if (blobFallbackTried.current || !item.id) {
      setFailed(true);
      return;
    }
    blobFallbackTried.current = true;
    setLoading(true);

    void fetchPreviewBlobFallback(item).then((result) => {
      setSrc((prev) => {
        revokeBlobUrl(prev);
        return result?.src ?? null;
      });
      if (result) {
        setContentType(result.contentType);
        setFailed(false);
      } else {
        setFailed(true);
      }
      setLoading(false);
    });
  }, [item]);

  if (loading) {
    return (
      <div className={`file-preview file-preview-${variant} file-preview-loading ${className}`}>
        <Loader2 size={variant === 'full' ? 28 : 18} className="spin" />
      </div>
    );
  }

  if (failed || !src) {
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
        src={src}
        alt={item.filename ?? 'File preview'}
        loading={variant === 'thumbnail' ? 'lazy' : 'eager'}
        decoding="async"
        onError={handleImgError}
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
