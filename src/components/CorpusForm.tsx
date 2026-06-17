/**
 * ═══════════════════════════════════════════════════════════════════════════
 * CorpusForm.tsx — Formulario reutilizable create/edit para corpus
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Componente de formulario desacoplado del API
 *
 * Buena práctica: el formulario NO llama a Igniral directamente.
 * Solo valida input local y delega via onSubmit → el padre llama corpusService.
 *
 * Reutilizado en:
 *   - CorpusNew.tsx    → corpusService.create()
 *   - CorpusDetail.tsx → corpusService.update()
 */
import React from 'react';

/** Campos editables del schema corpus (sin id ni createdAt) */
export interface CorpusFormValues {
  title: string;
  body: string;
}

/** Props del formulario — el padre controla loading y la acción al submit */
interface CorpusFormProps {
  /** Valores iniciales; vacíos para crear, poblados para editar */
  initial?: CorpusFormValues;
  /** Texto del botón submit, ej. "Crear" o "Guardar cambios" */
  submitLabel: string;
  /** Deshabilita botones mientras la petición Igniral está en vuelo */
  loading?: boolean;
  /** Callback invocado con datos trimmeados — padre hace POST o PUT */
  onSubmit: (values: CorpusFormValues) => void | Promise<void>;
  /** Si se provee, muestra botón Cancelar */
  onCancel?: () => void;
}

/**
 * Formulario controlado para title + body del recurso corpus.
 * Los campos `required` del HTML son validación mínima; Igniral también valida el schema.
 */
const CorpusForm: React.FC<CorpusFormProps> = ({
  initial = { title: '', body: '' },
  submitLabel,
  loading = false,
  onSubmit,
  onCancel,
}) => {
  const [title, setTitle] = React.useState(initial.title);
  const [body, setBody] = React.useState(initial.body);

  /** Previene reload de página y delega al padre la llamada API */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({ title: title.trim(), body: body.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: '1.5rem' }}>
      <div className="form-group">
        <label className="form-label" htmlFor="corpus-title">Título</label>
        <input
          id="corpus-title"
          className="form-control"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Guía de storytelling"
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="corpus-body">Contenido</label>
        <textarea
          id="corpus-body"
          className="form-control"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Texto del corpus..."
          rows={8}
          required
          style={{ resize: 'vertical' }}
        />
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Guardando...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
};

export default CorpusForm;
