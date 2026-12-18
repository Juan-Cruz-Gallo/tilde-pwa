export const PALETTE = [
  '#52D017', '#34C759', '#00B894', '#00C7BE', '#30B0C7', '#0A84FF', '#5856D6',
  '#AF52DE', '#FF2D55', '#FF3B30', '#FF6B3D', '#FF9500', '#FFCC00', '#8E8E93',
];

/** Curated accent choices for the app chrome (categories use the full PALETTE). */
export const ACCENT_PALETTE = ['#00B4D8', '#52D017', '#0A84FF', '#AF52DE', '#FF3B30', '#FF9500', '#8E8E93'];

export const DEFAULT_ACCENT = '#52D017';
export const DARK_TEXT = '#1C1C1E';
export const LIGHT_TEXT = '#FFFFFF';

export const isHex = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

function channel(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * White text whenever it is readable (WCAG 3:1, the large/bold text threshold), otherwise
 * near-black. Pure "always white" fails on light colors: white on #52D017 is only ~2:1.
 */
export function readableText(bg) {
  if (!isHex(bg)) return DARK_TEXT;
  return contrast(bg, LIGHT_TEXT) >= 3 ? LIGHT_TEXT : DARK_TEXT;
}

export function withAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
