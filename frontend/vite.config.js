import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Intentionally no server.proxy: the React app calls the Express API directly.
export default defineConfig({
  plugins: [react()]
});
