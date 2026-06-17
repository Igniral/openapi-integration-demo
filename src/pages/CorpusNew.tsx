/**
 * ═══════════════════════════════════════════════════════════════════════════
 * CorpusNew.tsx — Creación de registros (POST)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Crear datos en Igniral
 *
 * Flujo:
 *   1. Usuario completa CorpusForm
 *   2. onSubmit → corpusService.create()
 *   3. Igniral: POST /api/corpus con body JSON
 *   4. Respuesta incluye el registro con `id` generado
 *   5. Navegamos a /corpus/:id para ver el detalle
 *
 * El campo createdAt se envía en ISO 8601; Igniral puede también generarlo
 * si lo defines como auto en el schema.
 */
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import CorpusForm from '../components/CorpusForm';
import { corpusService } from '../services/corpusService';

const CorpusNew: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  /**
   * Handler del formulario — única responsabilidad: llamar POST y navegar.
   * @param values - title y body validados por CorpusForm
   */
  const handleSubmit = async (values: { title: string; body: string }) => {
    setLoading(true);
    setError('');
    try {
      const created = await corpusService.create({
        ...values,
        createdAt: new Date().toISOString(),
      });
      navigate(`/corpus/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear');
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <Link to="/corpus" className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
        <ArrowLeft size={16} />
        Volver
      </Link>
      <h1 className="heading-xl" style={{ marginBottom: '1rem' }}>Nuevo corpus</h1>
      {error && <div className="alert alert-error">{error}</div>}
      <CorpusForm submitLabel="Crear" loading={loading} onSubmit={handleSubmit} onCancel={() => navigate('/corpus')} />
    </div>
  );
};

export default CorpusNew;
