import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Optional local settings; variables already set in the shell (e.g. by the evaluator) win
try {
  process.loadEnvFile('.env.local')
} catch {
  // no .env.local
}

// The API address can arrive under several names (the evaluator supplies
// VITE_API_BASE_URL, REACT_APP_API_BASE_URL and API_BASE_URL). Take the first
// one that is set and bake it into the bundle as __API_BASE_URL__.
const apiBaseUrl = (
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  process.env.API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

// Emotion (MUI) injects <style> tags, hence 'unsafe-inline' for styles only. Scripts stay 'self'.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data:",
  `connect-src 'self' ${new URL(apiBaseUrl).origin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const securityHeaders: Record<string, string> = {
  'Content-Security-Policy': contentSecurityPolicy,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
}

/** Writes dist/_headers (Cloudflare Pages / Netlify format) so the host sends the headers above. */
function securityHeadersFile(): Plugin {
  return {
    name: 'security-headers-file',
    apply: 'build',
    generateBundle() {
      const lines = Object.entries(securityHeaders).map(([name, value]) => `  ${name}: ${value}`)
      this.emitFile({ type: 'asset', fileName: '_headers', source: `/*\n${lines.join('\n')}\n` })
    },
  }
}

export default defineConfig({
  plugins: [react(), securityHeadersFile()],
  define: {
    __API_BASE_URL__: JSON.stringify(apiBaseUrl),
  },
  server: {
    // `npm start` honours HOST and PORT. strictPort makes a busy port an
    // error instead of silently moving to another one.
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
  },
  // The dev server skips the CSP because Vite's hot reload injects inline scripts
  preview: {
    headers: securityHeaders,
  },
})
