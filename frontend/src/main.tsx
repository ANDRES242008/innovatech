import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { useSesion } from './store/sesion';
import './index.css';

// Al abrir la página: comprobar si hay una sesión guardada en la cookie
void useSesion.getState().iniciar();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
