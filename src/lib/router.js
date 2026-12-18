// Tiny hash router: survives reloads, needs no server rewrites (GitHub Pages friendly).
import { useSyncExternalStore } from 'react';

let depth = 0; // in-app navigation depth, so "back" never leaves the app
let direction = 'none';

const ROUTES = [
  { name: 'home', pattern: /^\/?$/ },
  { name: 'next7', pattern: /^\/semana$/ },
  { name: 'completed', pattern: /^\/completadas$/ },
  { name: 'scheduled', pattern: /^\/programado$/ },
  { name: 'settings', pattern: /^\/opciones$/ },
  { name: 'routines', pattern: /^\/rutinas$/ },
  { name: 'category', pattern: /^\/categoria\/([^/]+)$/, param: 'id' },
];

function parse(hash) {
  const path = decodeURIComponent(hash.replace(/^#/, '')) || '/';
  for (const route of ROUTES) {
    const match = path.match(route.pattern);
    if (match) return { name: route.name, path, params: route.param ? { [route.param]: match[1] } : {} };
  }
  return { name: 'home', path: '/', params: {} };
}

let current = parse(window.location.hash);

function subscribe(listener) {
  const onChange = () => {
    current = parse(window.location.hash);
    listener();
  };
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export const useRoute = () => useSyncExternalStore(subscribe, () => current);
export const getDirection = () => direction;

export function navigate(path) {
  if (parse(`#${path}`).path === current.path) return;
  depth += 1;
  direction = 'forward';
  window.location.hash = path;
}

export function goBack() {
  direction = 'back';
  if (depth > 0) {
    depth -= 1;
    window.history.back();
  } else {
    window.location.replace('#/');
  }
}
