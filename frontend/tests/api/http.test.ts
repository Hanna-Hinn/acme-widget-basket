import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { logger } from '../../src/lib/logger'
import { http } from '../../src/api/http'

afterEach(() => vi.restoreAllMocks())

describe('http', () => {
  it('sends a request ID and asks for JSON on every call', async () => {
    let sent: InternalAxiosRequestConfig | undefined
    await http.get('/products', {
      adapter: async (config) => {
        sent = config
        return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
      },
    })

    expect(sent?.headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/)
    expect(sent?.headers.get('Accept')).toBe('application/json')
    expect(sent?.baseURL).toBe('/api')
  })

  it('logs a failed call with its request ID, then still rejects', async () => {
    const logged = vi.spyOn(logger, 'error').mockImplementation(() => {})

    const call = http.post('/basket/quote', { codes: ['X99'] }, {
      adapter: async (config) => {
        throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, {
          status: 422, statusText: '', data: {}, headers: new AxiosHeaders({ 'x-request-id': 'req-9' }), config,
        })
      },
    })

    await expect(call).rejects.toBeInstanceOf(AxiosError)
    expect(logged).toHaveBeenCalledWith('api.failed', expect.objectContaining({
      method: 'POST', url: '/basket/quote', status: 422, request_id: 'req-9',
    }))
  })
})
