import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    minify: 'esbuild',
    rollupOptions: {
      input: { main: './index.html' }
    }
  },
  server: {
    port: 5173,
    open: true
  },
  envPrefix: 'VITE_'
});