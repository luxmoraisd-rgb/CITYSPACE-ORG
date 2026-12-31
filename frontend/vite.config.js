import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'resolve-fallbacks',
      resolveId(source) {
        if (source.endsWith('footer/Footer') || source.endsWith('footer/Footer.jsx')) {
          return path.resolve(__dirname, 'src/components/home/Footer.jsx')
        }
        if (source.endsWith('booking/BookingSteps') || source.endsWith('booking/BookingSteps.jsx')) {
          return path.resolve(__dirname, 'src/components/play/PlayBookingSteps.jsx')
        }
        if (source.endsWith('services/activityapi') || source.endsWith('services/activityapi.js')) {
          return path.resolve(__dirname, 'src/api/activityApi.js')
        }
        return null
      },
    },
  ],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
      '/vendor-api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/vendor-api/, '/api'),
      },
      '/uploads': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
})
