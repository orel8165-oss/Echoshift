import { defineConfig } from 'vite';
export default defineConfig({ build: { target: 'es2022', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 }, server: { port: 5199, strictPort: true }, worker: { format: 'es' } });
