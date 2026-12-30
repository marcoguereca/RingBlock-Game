import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Maquetas del menú (no son parte del juego publicado). Se construyen dentro de dist/ para abrirlas
// junto al juego y que usen tu robot guardado:  npx vite build && npx vite build -c propuestas/vite.config.ts
const here = __dirname;
export default defineConfig({
  root: here,
  base: './',
  publicDir: false,
  build: {
    outDir: resolve(here, '../dist/propuestas'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: ['index', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17'].map((n) => resolve(here, `${n}.html`)) },
  },
});
