import { useEffect } from 'react';
import { readableText } from '../lib/colors';

export const THEME_COLORS = { light: '#F2F2F7', dark: '#000000' };
const themeBackground = () => THEME_COLORS[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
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
 * Light / dark appearance. Sets data-theme on <html> (every color comes from CSS tokens), paints
 * html with the theme background (the inline pre-paint style is replaced) and updates theme-color:
 * #000000 dark, #F2F2F7 light. The status bar style is fixed to black-translucent in index.html,
 * so the page itself fills the area behind the iPhone status bar.
 */
export function useThemeMode(requested) {
  const theme = requested === 'dark' ? 'dark' : 'light'; // defensive: anything else is light
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.backgroundColor = '';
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
