import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

registerSW({ immediate: true, onRegisterError: (e) => console.warn('[APUSH] offline mode unavailable', e) });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ErrorBoundary where="app">
        <App />
      </ErrorBoundary>
    </HashRouter>
  </StrictMode>,
);
