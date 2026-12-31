import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import prerender from './prerender.js';

export default defineConfig({
  // react = JSX and instant updates while developing, prerender = see prerender.js
  plugins: [react(), prerender()],
  build: {
    // three.js is big. It is a separate download that starts after the text, so this is fine.
    chunkSizeWarningLimit: 1200,
  },
});
