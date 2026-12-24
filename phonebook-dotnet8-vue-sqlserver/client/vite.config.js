import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // During development the Vite server proxies API calls to Kestrel.
    // In production, `npm run build` outputs into the API project's wwwroot
    // so one host serves both the SPA and the JSON API.
    proxy: {
      '/api': {
        target: 'http://localhost:5117',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../PhonebookApp.Api/wwwroot',
    emptyOutDir: true,
  },
})
