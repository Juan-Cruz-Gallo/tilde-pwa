import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

// iOS Safari only applies :active styles (press feedback, toggle squash) when a touch listener exists.
document.addEventListener('touchstart', () => {}, { passive: true });

// Ask the browser not to evict our LocalStorage/caches under storage pressure.
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      const announce = (worker) => window.dispatchEvent(new CustomEvent('app-update', { detail: worker }));
      if (registration.waiting && navigator.serviceWorker.controller) announce(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          // Only an update (not the first install) needs the user's go-ahead to reload.
          if (worker.state === 'installed' && navigator.serviceWorker.controller) announce(worker);
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
    } catch (error) {
      console.error('No se pudo registrar el service worker', error);
    }
  });
}
