import { useEffect } from 'react';
import { useAppState } from './lib/store';
import { getDirection, useRoute } from './lib/router';
import { useAccent, useThemeMode } from './hooks/useTheme';
import { useViewport } from './hooks/useViewport';
import { useReminders } from './hooks/useReminders';
import UIProvider from './components/UIProvider';
import { useUI } from './components/ui-context';
import HomeScreen from './screens/HomeScreen';
import Next7Screen from './screens/Next7Screen';
import CategoryScreen from './screens/CategoryScreen';
import CompletedScreen from './screens/CompletedScreen';
import ScheduledScreen from './screens/ScheduledScreen';
import RoutinesScreen from './screens/RoutinesScreen';
import SettingsScreen from './screens/SettingsScreen';

function Screens() {
  const route = useRoute();
  const direction = getDirection();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.path]);

  let screen;
  switch (route.name) {
    case 'next7':
      screen = <Next7Screen />;
      break;
    case 'completed':
      screen = <CompletedScreen />;
      break;
    case 'scheduled':
      screen = <ScheduledScreen />;
      break;
    case 'settings':
      screen = <SettingsScreen />;
      break;
    case 'routines':
      screen = <RoutinesScreen />;
      break;
    case 'category':
      screen = <CategoryScreen id={route.params.id} />;
      break;
    default:
      screen = <HomeScreen />;
  }

  const animation = direction === 'forward' ? 'screen-forward' : direction === 'back' ? 'screen-back' : '';
  return (
    <main key={route.path} className={animation}>
      {screen}
    </main>
  );
}

/** Shows an in-app toast too, since the system banner may not appear while the app is in front. */
function Reminders() {
  const { showToast } = useUI();
  useReminders((task) => showToast(`Recordatorio: ${task.title}`, { duration: 6000 }));
  return null;
}

export default function App() {
  const { settings } = useAppState();
  useAccent(settings.accent);
  useThemeMode(settings.theme);
  useViewport();

  return (
    <UIProvider>
      <Screens />
      <Reminders />
    </UIProvider>
  );
}
