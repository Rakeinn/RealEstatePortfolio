import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function cleanReactAssets() {
  return {
    name: 'clean-react-assets',
    buildStart() {
      const assetsDir = path.resolve(__dirname, '../wwwroot/react-assets');
      if (fs.existsSync(assetsDir)) {
        fs.rmSync(assetsDir, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), cleanReactAssets()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/images': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/videos': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/css': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: '../wwwroot',
    emptyOutDir: false,
    assetsDir: 'react-assets'
  }
});
