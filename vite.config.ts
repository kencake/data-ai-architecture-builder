/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// GitHub Pages serves from /<repo>/. Override with BASE_PATH env if the repo
// name differs. Locally (dev) base is '/'.
const base =
  process.env.BASE_PATH ??
  (process.env.NODE_ENV === 'production' ? '/data-ai-architecture-builder/' : '/');

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: {
      '@data': path.resolve(__dirname, 'src/data'),
      '@engine': path.resolve(__dirname, 'src/engine'),
      '@components': path.resolve(__dirname, 'src/components'),
      '@modes': path.resolve(__dirname, 'src/modes'),
      '@state': path.resolve(__dirname, 'src/state'),
      '@styles': path.resolve(__dirname, 'src/styles'),
      '@lib': path.resolve(__dirname, 'src/lib'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
