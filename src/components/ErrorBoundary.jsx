import { Component } from 'react';
import { STORAGE_KEY } from '../lib/storage';
import { todayKey } from '../lib/dates';

/** Downloads exactly what is in LocalStorage, so nothing is lost even if it no longer parses. */
function downloadRawData() {
  const raw = localStorage.getItem(STORAGE_KEY) ?? '{}';
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `cykl-respaldo-${todayKey()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const button = {
  font: 'inherit',
  fontWeight: 600,
  padding: '12px 16px',
  borderRadius: 12,
  border: 0,
  marginTop: 10,
  width: '100%',
};

/**
 * Last line of defense: a render error shows a readable screen with the exact error
 * (instead of React unmounting everything into a blank page) and ways to recover.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Cykl render error', error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const detail = `${error.name}: ${error.message}\n\n${navigator.userAgent}`;
    return (
      <div style={{ minHeight: '100dvh', padding: 'max(env(safe-area-inset-top), 24px) 24px 24px', background: '#F2F2F7', color: '#1C1C1E', font: '16px -apple-system, sans-serif' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Algo salió mal</h1>
        <p style={{ marginTop: 8, lineHeight: 1.4 }}>Tus datos siguen guardados en este dispositivo. Si se repite, mandá este detalle:</p>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#fff', padding: 12, borderRadius: 12, fontSize: 13, marginTop: 12 }}>{detail}</pre>
        <button type="button" style={{ ...button, background: '#1C1C1E', color: '#fff' }} onClick={() => location.reload()}>
          Reintentar
        </button>
        <button
          type="button"
          style={{ ...button, background: '#fff', color: '#1C1C1E' }}
          onClick={() => {
            window.location.hash = '#/';
            this.setState({ error: null });
          }}
        >
          Volver al inicio
        </button>
        <button type="button" style={{ ...button, background: '#fff', color: '#1C1C1E' }} onClick={downloadRawData}>
          Descargar mis datos (.json)
        </button>
      </div>
    );
  }
}
