import { SCHEMA_VERSION, sanitizeData } from './storage';
import { todayKey } from './dates';

export function buildBackup(state) {
  return {
    app: 'tilde',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: { categories: state.categories, tasks: state.tasks, settings: state.settings },
  };
}

/** Uses the share sheet on iOS (lets you "Guardar en Archivos"), falls back to a download. */
export async function exportBackup(state) {
  const json = JSON.stringify(buildBackup(state), null, 2);
  const fileName = `tilde-respaldo-${todayKey()}.json`;
  const file = new File([json], fileName, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Respaldo de Tilde' });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

/** Parses and validates a backup file. Throws an Error with a Spanish message when invalid. */
export async function readBackup(file) {
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const payload = parsed?.data ?? parsed;
  if (!Array.isArray(payload?.tasks) || !Array.isArray(payload?.categories)) {
    throw new Error('El archivo no parece un respaldo de Tilde.');
  }
  return sanitizeData(payload);
}
