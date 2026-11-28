import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { quoteBasket } from '../../src/api/basket'
import type { BasketQuote } from '../../src/api/types'
import { useQuote } from '../../src/hooks/useQuote'

vi.mock('../../src/api/basket')

beforeEach(() => vi.mocked(quoteBasket).mockReset())

const quote = (total: string): BasketQuote => ({
  lines: [], discounts: [], subtotal: total, discount: '0.00', delivery: '0.00', total,
})

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

describe('useQuote', () => {
  it('never lets a slow old answer replace a newer one', async () => {
    const first = deferred<BasketQuote>()
    const second = deferred<BasketQuote>()
    vi.mocked(quoteBasket).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)

    const { result, rerender } = renderHook(({ codes }) => useQuote(codes), { initialProps: { codes: ['R01'] } })
    rerender({ codes: ['R01', 'R01'] })

    second.resolve(quote('54.37')) // the newer basket answers first…
    await waitFor(() => expect(result.current.quote?.total).toBe('54.37'))
    first.resolve(quote('37.90')) // …then the old one arrives late
    await new Promise((r) => setTimeout(r, 10))

    expect(result.current.quote?.total).toBe('54.37')
    expect(result.current.loading).toBe(false)
  })

  it('asks again when retry is called after a failure', async () => {
    vi.mocked(quoteBasket).mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(quote('37.90'))

    const { result } = renderHook(() => useQuote(['R01']))
    await waitFor(() => expect(result.current.error?.kind).toBe('network'))

    result.current.retry()

    await waitFor(() => expect(result.current.quote?.total).toBe('37.90'))
    expect(result.current.error).toBeUndefined()
  })

  it('does not show an old price as current after the basket is emptied and refilled', async () => {
    const pending = deferred<BasketQuote>()
    vi.mocked(quoteBasket).mockResolvedValueOnce(quote('37.90')).mockReturnValueOnce(pending.promise)

    const { result, rerender } = renderHook(({ codes }) => useQuote(codes), { initialProps: { codes: ['R01'] } })
    await waitFor(() => expect(result.current.quote?.total).toBe('37.90'))
    rerender({ codes: [] })
    rerender({ codes: ['R01'] }) // same basket as before, but a new question

    expect(result.current.loading).toBe(true)
    expect(result.current.quote).toBeUndefined()
  })
})
