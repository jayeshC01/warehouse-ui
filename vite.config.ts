import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The API address can arrive under several names (the evaluator supplies
// VITE_API_BASE_URL, REACT_APP_API_BASE_URL and API_BASE_URL). Take the first
// one that is set and bake it into the bundle as __API_BASE_URL__.
const apiBaseUrl =
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  process.env.API_BASE_URL ||
  'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  define: {
    __API_BASE_URL__: JSON.stringify(apiBaseUrl.replace(/\/+$/, '')),
  },
  server: {
    // `npm start` honours HOST and PORT. strictPort makes a busy port an
    // error instead of silently moving to another one.
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
  },
})
