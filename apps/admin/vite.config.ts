import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Served from GitHub Pages at https://eyucedag.github.io/gezgin/
export default defineConfig({
  base: '/gezgin/',
  plugins: [react()],
  server: { fs: { allow: ['../..'] } },
  build: { outDir: 'dist', sourcemap: false },
});
