import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://89.116.30.180:8000",
        changeOrigin: true,
        rewrite: (apiPath) => apiPath.replace(/^\/api/, ""),
      },
    },
  },
  preview: {
    proxy: {
      "/api": {
        target: "http://89.116.30.180:8000",
        changeOrigin: true,
        rewrite: (apiPath) => apiPath.replace(/^\/api/, ""),
      },
    },
  },
})
