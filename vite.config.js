import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config — the React plugin gives us JSX + fast refresh.
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is big; it lives in its own lazy-loaded chunk, so this warning is expected.
    chunkSizeWarningLimit: 1200,
  },
});
