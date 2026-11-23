// Vite is the tool that runs the React app during development and builds it for production.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173, // open http://localhost:5173 in the browser
  },
});
