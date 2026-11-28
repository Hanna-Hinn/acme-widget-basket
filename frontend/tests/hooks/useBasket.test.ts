import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useBasket } from '../../src/hooks/useBasket'

const KEY = 'acme-basket'
const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(KEY, JSON.stringify({ version: 1, items: { R01: 1 }, saved_at: sixDaysAgo }))
})

const savedAt = () => JSON.parse(localStorage.getItem(KEY)!).saved_at

describe('useBasket', () => {
  // The 7 days run from the last CHANGE (D29): just visiting the page must not keep a basket alive.
  it('does not refresh the saved date when the page merely loads', () => {
    renderHook(() => useBasket())

    expect(savedAt()).toBe(sixDaysAgo)
  })

  it('refreshes the saved date when the basket changes', () => {
    const { result } = renderHook(() => useBasket())

    act(() => result.current.add('R01'))

    expect(savedAt()).not.toBe(sixDaysAgo)
    expect(result.current.count).toBe(2)
  })
})
