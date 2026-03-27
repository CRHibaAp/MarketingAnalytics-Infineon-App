import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    open: false,
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8002',
        changeOrigin: true,
        secure: false
      }
    }
  }
});
