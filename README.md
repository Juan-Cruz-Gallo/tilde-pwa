# Tilde

Gestor de tareas, rutinas y categorías, 100 % offline, instalable en iPhone como PWA.

**App publicada:** https://juan-cruz-gallo.github.io/tilde-pwa/

Cada push a `main` la vuelve a publicar con `.github/workflows/deploy-pages.yml` (requiere Settings > Pages > Source = GitHub Actions).

## Uso

```bash
npm install
npm run dev       # desarrollo (http://localhost:5173, también en la red local)
npm run build     # genera dist/ con el service worker precacheado
npm run preview   # sirve dist/ para probar la PWA
```

Para instalarla en el iPhone hay que servir `dist/` por **HTTPS** (GitHub Pages, Netlify, Cloudflare Pages…).
Luego en Safari: Compartir → Agregar a inicio. La build usa rutas relativas, así que funciona en un subdirectorio.

## Estructura

- `src/lib/` datos y lógica pura: fechas locales, recurrencias, store (LocalStorage), selectores de agenda, respaldo JSON, router por hash, notificaciones.
- `src/hooks/` gestos táctiles (deslizar y mantener presionado para arrastrar), recordatorios, tema, viewport del teclado.
- `src/components/` tarjetas de tarea, bottom sheets, modales de tarea y categoría, menú, toasts, drag & drop.
- `src/screens/` Inicio, Próximos 7 días, Categoría, Completadas, Programado, Rutinas, Opciones.
- `sw/service-worker.js` plantilla del service worker; `vite.config.js` le inyecta la lista de archivos al compilar.
- `scripts/generate-icons.mjs` regenera los PNG de íconos con Playwright.

## Límites conocidos

- Los recordatorios solo se disparan con la app abierta: sin un servidor de push no se pueden programar notificaciones futuras.
- En iOS, los datos de la app instalada están separados de los de Safari. Usá Exportar/Importar respaldo para moverlos.
