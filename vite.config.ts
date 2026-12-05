import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // glisse/ trae su propio node_modules/react; dos Reacts rompen los hooks en el build.
  resolve: { dedupe: ['react', 'react-dom'] },
  server: {
    port: 5173,
    host: 'localhost',
    strictPort: true
  }
});
