import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron/simple'
import path from 'node:path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // electron({
    //   main: {
    //     // Main process entry file
    //     entry: 'electron/main.ts',
    //   },
    //   preload: {
    //     // Preload script entry file
    //     input: 'electron/preload.ts',
    //   },
    //   // Optional: Use Node.js API in renderer process
    //   renderer: {},
    // }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Vite options for the renderer process
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
