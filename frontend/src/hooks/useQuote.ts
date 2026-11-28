import { useEffect, useState } from 'react'
import { quoteBasket } from '../api/basket'
import { toApiError, type ApiError } from '../api/errors'
import type { BasketQuote } from '../api/types'

interface QuoteState {
  quote?: BasketQuote
  loading: boolean
  error?: ApiError
}

/**
 * Asks the API for a fresh price whenever the basket changes. The previous request is cancelled,
 * so a slow old answer can never overwrite a newer one. An empty basket needs no request.
 */
export function useQuote(codes: string[]): QuoteState {
  const key = codes.join(',')
  // The latest answer, labelled with the basket it belongs to.
  const [answer, setAnswer] = useState<{ key: string; quote?: BasketQuote; error?: ApiError }>({ key: '' })

  useEffect(() => {
    if (key === '') return

    const controller = new AbortController()
    quoteBasket(key.split(','), controller.signal).then(
      (quote) => setAnswer({ key, quote }),
      (error: unknown) => {
        const apiError = toApiError(error)
        if (apiError.kind !== 'cancelled') setAnswer({ key, error: apiError })
      },
    )

    return () => controller.abort()
  }, [key])

  if (key === '') return { loading: false }

  const current = answer.key === key
  // While a new price loads, keep showing the last one (the UI fades it) instead of flashing empty.
  return { quote: answer.quote, loading: !current, error: current ? answer.error : undefined }
}
