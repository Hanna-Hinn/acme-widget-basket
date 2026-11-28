import { AxiosError, AxiosHeaders, CanceledError } from 'axios'
import { describe, expect, it } from 'vitest'
import { toApiError } from '../../src/api/errors'

function responseError(status: number, data: unknown, requestId = 'req-1'): AxiosError {
  const headers = new AxiosHeaders({ 'x-request-id': requestId })
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    statusText: '',
    data,
    headers,
    config: { headers },
  })
}

describe('toApiError', () => {
  it('turns a 422 into a validation error with the server’s message and field errors', () => {
    const error = toApiError(
      responseError(422, {
        message: 'Unknown product code: X99.',
        errors: { 'codes.0': ['Unknown product code: X99.'] },
      }),
    )

    expect(error).toEqual({
      kind: 'validation',
      message: 'Unknown product code: X99.',
      fieldErrors: { 'codes.0': ['Unknown product code: X99.'] },
      requestId: 'req-1',
    })
  })

  it('turns a 500 into a server error that says what to do', () => {
    expect(toApiError(responseError(500, { message: 'Server Error' }))).toMatchObject({
      kind: 'server',
      message: 'The shop had a problem working out your prices. Try again in a moment.',
      requestId: 'req-1',
    })
  })

  it('turns no response at all into a network error', () => {
    expect(toApiError(new AxiosError('Network Error', 'ERR_NETWORK'))).toMatchObject({
      kind: 'network',
      message: 'Can’t reach the shop. Check your connection and try again.',
    })
  })

  it('recognises a cancelled request', () => {
    expect(toApiError(new CanceledError())).toMatchObject({ kind: 'cancelled' })
  })

  it('handles errors that did not come from the API', () => {
    expect(toApiError(new Error('boom'))).toMatchObject({ kind: 'network' })
  })
})
