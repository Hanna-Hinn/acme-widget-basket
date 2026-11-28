import { useCallback, useEffect, useState } from 'react'
import { toApiError, type ApiError } from '../api/errors'

export type ResourceState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'success'; data: T; error?: undefined }
  | { status: 'error'; data?: undefined; error: ApiError }

/** Loads one thing once (with a retry), written once for products, delivery tiers and offers. */
export function useApiResource<T>(fetcher: (signal: AbortSignal) => Promise<T>): ResourceState<T> & { retry: () => void } {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetcher(controller.signal).then(
      (data) => setState({ status: 'success', data }),
      (error: unknown) => {
        const apiError = toApiError(error)
        if (apiError.kind !== 'cancelled') setState({ status: 'error', error: apiError })
      },
    )

    return () => controller.abort()
  }, [fetcher, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
