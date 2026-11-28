import axios from 'axios'

export interface ApiError {
  kind: 'validation' | 'server' | 'network' | 'cancelled'
  /** Written for the shopper: says what happened and what to do. */
  message: string
  fieldErrors?: Record<string, string[]>
  /** Matches the server's log line for this request (X-Request-Id). */
  requestId?: string
}

/** Turns anything thrown by an API call into one shape the UI can show. */
export function toApiError(error: unknown): ApiError {
  if (axios.isCancel(error)) {
    return { kind: 'cancelled', message: 'The request was cancelled.' }
  }

  if (axios.isAxiosError(error) && error.response) {
    const { status, data, headers } = error.response
    const requestId = (headers['x-request-id'] as string | undefined) ?? undefined
    const body = (data ?? {}) as { message?: string; errors?: Record<string, string[]> }

    if (status === 422) {
      return { kind: 'validation', message: body.message ?? 'The basket could not be priced.', fieldErrors: body.errors, requestId }
    }

    return { kind: 'server', message: 'The shop had a problem working out your prices. Try again in a moment.', requestId }
  }

  return { kind: 'network', message: 'Can’t reach the shop. Check your connection and try again.' }
}
