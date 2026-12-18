// Local notifications. Limitation: browsers (iOS included) cannot schedule a notification
// for a future time without a push server, so reminders fire only while the app is running.

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window;

export const notificationPermission = () => (notificationsSupported() ? Notification.permission : 'unsupported');

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

export async function showLocalNotification(title, body, tag) {
  if (notificationPermission() !== 'granted') return false;
  const options = { body, tag, icon: './icons/icon-192.png', badge: './icons/icon-192.png' };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
      return true;
    }
    new Notification(title, options); // dev server / browsers without a service worker
    return true;
  } catch (error) {
    console.error('No se pudo mostrar la notificación', error);
    return false;
  }
}
