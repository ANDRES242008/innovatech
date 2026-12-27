import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo, las peticiones a /api se reenvían al backend (puerto 3000).
// Así el navegador ve un solo origen y la cookie de sesión funciona sin CORS.
const proxy = { '/api': 'http://localhost:3000' }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
