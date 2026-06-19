/**
 * DemoNew.tsx — Create records (POST)
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getApiErrorMessage } from '../api/config';
import DemoForm from '../components/DemoForm';
import { useReadOnly } from '../context/ReadOnlyContext';
import { demoService } from '../services/demoService';

const DemoNew: React.FC = () => {
  const navigate = useNavigate();
  const { readOnly, markReadOnlyFromError } = useReadOnly();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (readOnly) {
      navigate('/demo', { replace: true });
    }
  }, [readOnly, navigate]);

  const handleSubmit = async (values: { value: string }) => {
    if (readOnly) return;
    setLoading(true);
    setError('');
    try {
      await demoService.create(values);
      navigate('/demo');
    } catch (err) {
      markReadOnlyFromError(err);
      setError(getApiErrorMessage(err));
      setLoading(false);
    }
  };

  if (readOnly) return null;

  return (
    <div className="animate-fade">
      <Link to="/demo" className="btn btn-ghost" style={{ marginBottom: '1.25rem' }}>
        <ArrowLeft size={16} />
        Back
      </Link>

      <div className="page-intro" style={{ marginBottom: '1.5rem' }}>
        <span className="page-eyebrow">New</span>
        <h1 className="heading-xl">Create record</h1>
        <p className="text-muted" style={{ marginTop: '0.5rem' }}>
          Add a new demo entry to your workspace.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DemoForm
        title="New record"
        description="Choose a value for your demo record. You can edit it anytime."
        submitLabel="Create record"
        loading={loading}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/demo')}
      />
    </div>
  );
};

export default DemoNew;
