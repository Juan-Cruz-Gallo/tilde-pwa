import { useEffect } from 'react';
import { readableText } from '../lib/colors';

/** Applies the accent color app-wide through CSS variables. */
export function useAccent(accent) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-contrast', readableText(accent));
  }, [accent]);
}

/** Paints the page (and the iOS overscroll area) with a screen-specific background. */
export function usePageBackground(color) {
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    root.style.setProperty('--page-bg', color);
    meta?.setAttribute('content', color);
    return () => {
      root.style.setProperty('--page-bg', '#F8F9FA');
      meta?.setAttribute('content', '#F8F9FA');
    };
  }, [color]);
}
