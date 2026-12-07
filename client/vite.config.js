import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'motion', test: /node_modules[\\/]motion/ },
            { name: 'vendor', test: /node_modules[\\/](react|react-dom|react-router-dom|axios|zustand)/ },
          ],
        },
      },
    },
  },
});
