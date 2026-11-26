import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  return {
  define: {
    __CUSTOMER_USE_MOCK__: JSON.stringify(env.VITE_USE_MOCK !== 'false'),
    __CUSTOMER_API_URL__: JSON.stringify(env.VITE_API_URL || ''),
  },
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
  };
});
