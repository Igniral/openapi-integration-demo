/**
 * DemoForm.tsx — Reusable create/edit form for demo records
 */
import React from 'react';
import { PenLine } from 'lucide-react';

export interface DemoFormValues {
  value: string;
}

interface DemoFormProps {
  initial?: DemoFormValues;
  submitLabel: string;
  loading?: boolean;
  title?: string;
  description?: string;
  onSubmit: (values: DemoFormValues) => void | Promise<void>;
  onCancel?: () => void;
}

const DemoForm: React.FC<DemoFormProps> = ({
  initial = { value: '' },
  submitLabel,
  loading = false,
  title = 'Record details',
  description = 'Enter the value for this demo record.',
  onSubmit,
  onCancel,
}) => {
  const [value, setValue] = React.useState(initial.value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({ value: value.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel form-card">
      <div className="form-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
          <PenLine size={18} style={{ color: 'var(--accent-tertiary)' }} />
          <h2 className="heading-md">{title}</h2>
        </div>
        <p className="text-subtle">{description}</p>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="demo-value">Value</label>
        <input
          id="demo-value"
          className="form-control"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="What would you like to store?"
          required
          autoFocus
        />
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default DemoForm;
