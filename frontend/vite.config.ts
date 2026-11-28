import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/ — defineConfig comes from vitest/config so the `test` block type-checks.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Fixed port: fail loudly if it's taken instead of silently moving (the docs and scripts rely on 5173).
    port: 5173,
    strictPort: true,
    // The browser only talks to Vite; /api is forwarded to Laravel, so no CORS is needed in development.
    // API_URL lets the end-to-end tests point at their own backend (port 8100) without touching the dev one.
    proxy: { '/api': process.env.API_URL ?? 'http://127.0.0.1:8000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
  },
})
