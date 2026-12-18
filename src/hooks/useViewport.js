import { useEffect } from 'react';

/** Exposes the keyboard-aware visual viewport to CSS (--vvh, --kb) for bottom sheets on iOS. */
export function useViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const root = document.documentElement;
    const update = () => {
      const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty('--vvh', `${vv.height}px`);
      root.style.setProperty('--kb', `${keyboard}px`);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
}
