import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/plazos-mx/',
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: 0,
  },
  server: { port: 5176 },
  preview: { port: 4176 },
});
