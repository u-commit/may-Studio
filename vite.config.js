import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      '@components': path.resolve(import.meta.dirname, './src/components'),
      '@styles': path.resolve(import.meta.dirname, './src/assets/styles'),
      '@icons': path.resolve(import.meta.dirname, './src/assets/icons'),
    },
  },
  server: {
    watch: {
      usePolling: true,
    },
  },
});
