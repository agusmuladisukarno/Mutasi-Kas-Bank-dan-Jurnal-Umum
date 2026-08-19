import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Intercept and prevent benign IndexedDB / Firestore 'Database is closing' or tab-hidden errors from crashing the app
if (typeof window !== 'undefined') {
  const isClosingOrHiddenError = (err: any) => {
    if (!err) return false;
    const msg = (
      err.message ||
      err.name ||
      err.code ||
      err.reason ||
      String(err)
    ).toLowerCase();
    return (
      msg.includes('database is closing') ||
      msg.includes('connection is closing') ||
      msg.includes('closing/hidden') ||
      msg.includes('closing') ||
      msg.includes('hidden') ||
      msg.includes('indexeddb') ||
      msg.includes('quota limit exceeded') ||
      msg.includes('resource-exhausted') ||
      msg.includes('idbdatabase')
    );
  };

  window.addEventListener(
    'unhandledrejection',
    (event) => {
      if (isClosingOrHiddenError(event.reason)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        console.warn('Suppressed benign database closing/hidden unhandled rejection:', event.reason);
      }
    },
    true
  );

  window.addEventListener(
    'error',
    (event) => {
      if (isClosingOrHiddenError(event.error) || isClosingOrHiddenError(event.message)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        console.warn('Suppressed benign database error event:', event.message || event.error);
      }
    },
    true
  );

  const prevOnError = window.onerror;
  window.onerror = (message, source, lineno, colno, error) => {
    if (isClosingOrHiddenError(error) || isClosingOrHiddenError(message)) {
      console.warn('Suppressed window.onerror database closing/hidden event:', message);
      return true; // Prevents default error firing
    }
    if (prevOnError) {
      return prevOnError(message, source, lineno, colno, error);
    }
    return false;
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

