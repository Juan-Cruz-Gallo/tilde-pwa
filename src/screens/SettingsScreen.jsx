import { useRef, useState } from 'react';
import { Bell, ChevronDown, Download, Share, Upload } from 'lucide-react';
import { getState, replaceAllData, updateSettings, useAppState } from '../lib/store';
import { SWIPE_ACTIONS } from '../lib/storage';
import { exportBackup, readBackup } from '../lib/backup';
import {
  isIOS,
  isStandalone,
  notificationPermission,
  requestNotificationPermission,
  showLocalNotification,
} from '../lib/notifications';
import { goBack } from '../lib/router';
import { useUI } from '../components/ui-context';
import Header from '../components/Header';
import ColorGrid from '../components/ColorGrid';
import { ACCENT_PALETTE } from '../lib/colors';
import { SWIPE_META } from '../components/TaskCard';
import { Segmented, Toggle } from '../components/primitives';

function Group({ title, children, footer }) {
  return (
    <section>
      {title && <h2 className="mb-2 px-4 text-[13px] font-semibold tracking-wide text-muted uppercase">{title}</h2>}
      <div className="overflow-hidden rounded-2xl bg-surface shadow-card">{children}</div>
      {footer && <p className="mt-2 px-4 text-[12.5px] leading-snug text-muted">{footer}</p>}
    </section>
  );
}

function Row({ label, children, border = true }) {
  return (
    <div className={`flex min-h-[56px] items-center gap-3 px-4 py-2 ${border ? 'border-t border-line first:border-t-0' : ''}`}>
      <span className="min-w-0 flex-1 text-[16px]">{label}</span>
      {children}
    </div>
  );
}

/** Row with a native <select> overlay: on iOS it opens the system picker wheel. */
function SelectRow({ label, value, onChange, options }) {
  const current = options.find((o) => o.value === value);
  return (
    <Row label={label}>
      <span className="relative flex items-center gap-1 text-[16px] font-semibold" style={{ color: current?.color }}>
        {current?.label}
        <ChevronDown size={18} className="text-muted" />
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </span>
    </Row>
  );
}

function ActionRow({ icon: Icon, label, onClick, color = 'var(--accent)' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[56px] w-full items-center gap-3 border-t border-line px-4 text-left first:border-t-0 active:bg-fill"
    >
      <Icon size={20} style={{ color }} />
      <span className="flex-1 text-[16px] font-semibold" style={{ color }}>
        {label}
      </span>
    </button>
  );
}

const SWIPE_OPTIONS = SWIPE_ACTIONS.map((value) => ({ value, label: SWIPE_META[value].label, color: SWIPE_META[value].color }));

export default function SettingsScreen() {
  const { settings } = useAppState();
  const { showToast, openActionSheet } = useUI();
  const [permission, setPermission] = useState(notificationPermission);
  const fileRef = useRef(null);
  const ios = isIOS();
  const standalone = isStandalone();

  const enableNotifications = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      await showLocalNotification('¡Notificaciones activadas!', 'Así vas a ver tus recordatorios.', 'tilde-test');
      showToast('Notificaciones activadas');
    } else if (result === 'denied') {
      showToast('Permiso denegado. Podés cambiarlo en los ajustes del sistema.');
    }
  };

  const testNotification = async () => {
    const ok = await showLocalNotification('Recordatorio de prueba', 'Si ves esto, los recordatorios funcionan.', 'tilde-test');
    showToast(ok ? 'Notificación enviada' : 'No se pudo enviar la notificación');
  };

  const onExport = async () => {
    const result = await exportBackup(getState());
    if (result === 'downloaded') showToast('Respaldo descargado');
    if (result === 'shared') showToast('Respaldo listo');
  };

  const onImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const data = await readBackup(file);
      openActionSheet({
        title: 'Importar respaldo',
        message: `Contiene ${data.tasks.length} tareas y ${data.categories.length} categorías. Va a reemplazar todo lo que tenés ahora.`,
        actions: [
          {
            label: 'Reemplazar mis datos',
            danger: true,
            onSelect: () => {
              replaceAllData(data);
              showToast('Respaldo importado');
            },
          },
        ],
      });
    } catch (error) {
      showToast(error.message || 'No se pudo leer el archivo');
    }
  };

  let notificationText;
  if (permission === 'unsupported') {
    notificationText =
      ios && !standalone
        ? 'En iPhone primero tenés que instalar la app en la pantalla de inicio (iOS 16.4 o posterior).'
        : 'Este navegador no soporta notificaciones.';
  } else if (permission === 'denied') {
    notificationText = 'Están bloqueadas. Activalas desde Ajustes, Notificaciones, Cykl.';
  } else if (permission === 'granted') {
    notificationText = 'Activadas.';
  }

  return (
    <div className="min-h-dvh pb-[calc(env(safe-area-inset-bottom)+40px)]">
      <Header title="Opciones" onBack={goBack} />
      <div className="space-y-7 px-4 pt-2">
        {ios && !standalone && (
          <div className="flex gap-3 rounded-2xl p-4 shadow-card" style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
            <Share size={22} className="mt-0.5 shrink-0" />
            <p className="text-[14.5px] leading-snug">
              <strong>Instalá la app:</strong> en Safari tocá Compartir y después “Agregar a inicio”. Así se abre a pantalla completa y funciona sin conexión.
            </p>
          </div>
        )}

        <Group title="Apariencia" footer="Si la barra superior del iPhone no cambia de color, cerrá la app y volvé a abrirla.">
          <div className="p-3">
            <Segmented
              options={[
                { value: 'light', label: 'Claro' },
                { value: 'dark', label: 'Oscuro' },
              ]}
              value={settings.theme}
              onChange={(theme) => updateSettings({ theme })}
            />
          </div>
        </Group>

        <Group title="Lista">
          <Row label='Tareas "Cuando sea" arriba'>
            <Toggle label='Tareas "Cuando sea" arriba' checked={settings.anytimeOnTop} onChange={(v) => updateSettings({ anytimeOnTop: v })} />
          </Row>
          <Row label="Tareas completadas">
            <div className="w-[180px]">
              <Segmented
                options={[
                  { value: 'hide', label: 'Ocultar' },
                  { value: 'show', label: 'Mostrar' },
                ]}
                value={settings.showCompleted ? 'show' : 'hide'}
                onChange={(v) => updateSettings({ showCompleted: v === 'show' })}
              />
            </div>
          </Row>
        </Group>

        <Group title="Color de acento" footer="Botones, íconos y títulos de toda la app. Cada categoría tiene su propio color, que elegís al crearla o editarla.">
          <div className="p-4">
            <ColorGrid colors={ACCENT_PALETTE} columns={8} value={settings.accent} onChange={(accent) => updateSettings({ accent })} />
          </div>
        </Group>

        <Group title="Gestos" footer="Deslizá una tarea hacia un costado para ejecutar la acción elegida.">
          <SelectRow label="Deslizar a la derecha" value={settings.swipeRight} onChange={(v) => updateSettings({ swipeRight: v })} options={SWIPE_OPTIONS} />
          <SelectRow label="Deslizar a la izquierda" value={settings.swipeLeft} onChange={(v) => updateSettings({ swipeLeft: v })} options={SWIPE_OPTIONS} />
        </Group>

        <Group
          title="Notificaciones"
          footer="Los recordatorios suenan solo con la app abierta: sin un servidor, ningún navegador permite programarlos para cuando está cerrada. Al abrirla, te avisa de los que se pasaron hoy."
        >
          {notificationText && <Row label={notificationText} />}
          {permission === 'default' && <ActionRow icon={Bell} label="Activar notificaciones" onClick={enableNotifications} />}
          {permission === 'granted' && <ActionRow icon={Bell} label="Enviar notificación de prueba" onClick={testNotification} />}
        </Group>

        <Group title="Datos" footer="Todo se guarda solo en este dispositivo. Exportá un respaldo de vez en cuando para no perder nada.">
          <ActionRow icon={Download} label="Exportar respaldo (.json)" onClick={onExport} />
          <ActionRow icon={Upload} label="Importar respaldo (.json)" onClick={() => fileRef.current?.click()} />
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImportFile} />
        </Group>

        <p className="text-center text-[12.5px] text-muted">Cykl 1.1</p>
      </div>
    </div>
  );
}
