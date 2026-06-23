/** ReadOnlyBanner.tsx — Banner shown when Igniral blocks write operations (plan limits). */
import React from 'react';
import { useReadOnly } from '../context/ReadOnlyContext';

const ReadOnlyBanner: React.FC = () => {
  const { readOnly, readOnlyMessage } = useReadOnly();

  if (!readOnly) return null;

  return (
    <div className="alert alert-warning" style={{ marginBottom: '1rem' }}>
      <strong>Read-only mode.</strong>{' '}
      {readOnlyMessage ??
        'Your Igniral plan application limit was exceeded. Writes (create, update, delete) are disabled until you free a slot or upgrade.'}
    </div>
  );
};

export default ReadOnlyBanner;
