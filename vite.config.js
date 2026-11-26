import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the built panel works from any folder or static host.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5174 },
});
