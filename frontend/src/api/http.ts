import axios from 'axios'
import { logger } from '../lib/logger'

/**
 * The one Axios instance (decision D25). Only files in src/api import it; components and hooks never
 * see HTTP, so the library could be swapped by changing this folder alone.
 */
export const http = axios.create({
  baseURL: '/api', // the Vite dev server forwards /api to Laravel, so the browser talks to one origin
  timeout: 10_000, // a hung server can't freeze the basket
  headers: { Accept: 'application/json' },
})

// Every call carries an ID that the server writes into its logs (docs/design/09-logging.md).
// crypto.randomUUID only exists on HTTPS and localhost; elsewhere the server creates the ID instead.
http.interceptors.request.use((config) => {
  if (typeof crypto.randomUUID === 'function') config.headers.set('X-Request-Id', crypto.randomUUID())
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && !axios.isCancel(error)) {
      logger.error('api.failed', {
        method: error.config?.method?.toUpperCase(),
        url: error.config?.url,
        status: error.response?.status,
        request_id: error.response?.headers['x-request-id'] ?? error.config?.headers.get('X-Request-Id'),
      })
    }
    return Promise.reject(error)
  },
)
