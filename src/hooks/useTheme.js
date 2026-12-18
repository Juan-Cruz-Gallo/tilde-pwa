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
 * Light / dark / system appearance. Sets data-theme on <html> (all colors come from CSS tokens)
 * and follows the OS setting live while "system" is selected.
 */
export function useThemeMode(mode) {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
      document.documentElement.dataset.theme = resolved;
      if (!document.documentElement.style.getPropertyValue('--page-bg')) setThemeColorMeta(themeBackground());
    };
    apply();
    if (mode !== 'system') return undefined;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [mode]);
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
