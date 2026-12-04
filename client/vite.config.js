import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // In development, send /api calls to the Express server so we avoid CORS.
  // Port 5050, not 5000: macOS AirPlay Receiver uses 5000.
  server: { proxy: { '/api': 'http://localhost:5050' } },
})
