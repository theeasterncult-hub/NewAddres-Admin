import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + hash routes: the built site works on any static host or sub-folder.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
});
