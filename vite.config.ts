import { defineConfig } from 'vite';
import { mensajesDev } from './server/dev';

export default defineConfig({
  // Rutas relativas: el juego funciona en GitHub Pages (usuario.github.io/repositorio/) y en cualquier carpeta.
  base: './',
  // Al programar, los mensajes de «Dudas y quejas» se atienden en la computadora.
  plugins: [mensajesDev()],
  server: {
    host: '127.0.0.1',
    port: 5188,
    strictPort: true,
    // Las peleas en línea necesitan Cloudflare: si está corriendo `wrangler dev` en el 8788, se usan sus salas.
    proxy: Object.fromEntries(['/api/sala', '/api/espera'].map((path) => [path, { target: 'http://127.0.0.1:8788', ws: true }])),
  },
  preview: {
    host: '127.0.0.1',
    port: 4188,
    strictPort: true,
  },
  build: {
    // Sin mapas del código: se publicarían con los comentarios (y el nombre del autor).
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
});
