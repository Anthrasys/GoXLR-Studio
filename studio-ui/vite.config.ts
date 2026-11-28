import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    outDir: path.resolve(__dirname, '../daemon/web-content'),
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:14564',
        changeOrigin: true,
        ws: true,
      },
      '/files': {
        target: 'http://127.0.0.1:14564',
        changeOrigin: true,
      },
    },
  },
});
