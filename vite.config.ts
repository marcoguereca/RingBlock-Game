import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas: el juego funciona en GitHub Pages (usuario.github.io/repositorio/) y en cualquier carpeta.
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5188,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4188,
    strictPort: true,
  },
  build: {
    sourcemap: true,
    chunkSizeWarningLimit: 900,
  },
});
