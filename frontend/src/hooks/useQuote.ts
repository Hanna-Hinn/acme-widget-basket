import { useCallback, useEffect, useState } from 'react'
import { quoteBasket } from '../api/basket'
import { toApiError, type ApiError } from '../api/errors'
import type { BasketQuote } from '../api/types'

interface QuoteState {
  quote?: BasketQuote
  loading: boolean
  error?: ApiError
  retry: () => void
}

/**
 * Asks the API for a fresh price whenever the basket changes. A newer basket cancels the older
 * request, and an answer that still arrives for a cancelled request is ignored, so a slow old price
 * can never replace a newer one. An empty basket needs no request.
 */
export function useQuote(codes: string[]): QuoteState {
  const key = codes.join(',')
  const [attempt, setAttempt] = useState(0)
  // The latest answer, labelled with the basket (and attempt) it belongs to.
  const [answer, setAnswer] = useState<{ key: string; attempt: number; quote?: BasketQuote; error?: ApiError }>({ key: '', attempt: 0 })

  useEffect(() => {
    if (key === '') return

    const controller = new AbortController()
    quoteBasket(key.split(','), controller.signal).then(
      (quote) => {
        if (!controller.signal.aborted) setAnswer({ key, attempt, quote })
      },
      (error: unknown) => {
        const apiError = toApiError(error)
        if (!controller.signal.aborted && apiError.kind !== 'cancelled') setAnswer({ key, attempt, error: apiError })
      },
    )

    return () => controller.abort()
  }, [key, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  // Emptying the basket forgets the last answer, so refilling it with the same items can't show that
  // old answer as current while the new question is still being priced.
  if (key === '' && answer.key !== '') setAnswer({ key: '', attempt })

  if (key === '') return { loading: false, retry }

  const current = answer.key === key && answer.attempt === attempt
  // While a new price loads, keep showing the last one (the UI fades it) instead of flashing empty.
  return { quote: answer.quote, loading: !current, error: current ? answer.error : undefined, retry }
}
