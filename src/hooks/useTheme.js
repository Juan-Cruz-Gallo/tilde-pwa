import { useEffect } from 'react';
import { readableText } from '../lib/colors';

const themeBackground = () => getComputedStyle(document.documentElement).getPropertyValue('--app-bg').trim();
const setThemeColorMeta = (color) => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);

/** Applies the accent color app-wide through CSS variables. */
export function useAccent(accent) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-contrast', readableText(accent));
  }, [accent]);
}

/**
 * Light / dark appearance. Sets data-theme on <html> (every color comes from CSS tokens) and keeps
 * the iOS chrome in sync: theme-color for the status bar background and the status bar style.
 * iOS reads apple-mobile-web-app-status-bar-style only at launch, so a change there fully applies
 * the next time the app is opened; the inline script in index.html sets it before that read.
 */
export function useThemeMode(requested) {
  const theme = requested === 'dark' ? 'dark' : 'light'; // defensive: anything else is light
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
      ?.setAttribute('content', theme === 'dark' ? 'black-translucent' : 'default');
    if (!root.style.getPropertyValue('--page-bg')) setThemeColorMeta(themeBackground());
  }, [theme]);
}

/** Paints the page (and the iOS overscroll area) with a screen-specific background. */
export function usePageBackground(color) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--page-bg', color);
    setThemeColorMeta(color);
    return () => {
      root.style.removeProperty('--page-bg');
      setThemeColorMeta(themeBackground());
    };
  }, [color]);
}
