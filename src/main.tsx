/**
 * Punto de entrada de la aplicación React.
 *
 * TUTORIAL: Arranque mínimo
 *   1. Monta React en el div#root de index.html
 *   2. StrictMode activa checks extra en desarrollo (doble render de effects)
 *   3. App.tsx contiene router + AuthProvider
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
