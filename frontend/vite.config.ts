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
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
