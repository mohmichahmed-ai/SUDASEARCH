import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],\n  server: {\n    proxy: {\n      '/api': {\n        target: 'http://localhost:8787',\n        changeOrigin: true,\n      },\n    },\n  },
})
