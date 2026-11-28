import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BASKET_TTL_MS, loadBasket, saveBasket } from '../../src/lib/basketStorage'

const KEY = 'acme-basket'
const NOW = Date.parse('2026-11-28T10:00:00Z')

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('basket storage', () => {
  it('saves the quantities and restores them', () => {
    saveBasket({ R01: 2, B01: 1 }, NOW)

    expect(loadBasket(NOW + 1000)).toEqual({ R01: 2, B01: 1 })
  })

  it('saves only codes, quantities and the time — never prices', () => {
    saveBasket({ R01: 2 }, NOW)

    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({
      version: 1,
      items: { R01: 2 },
      saved_at: '2026-11-28T10:00:00.000Z',
    })
  })

  it('keeps a basket for 7 days', () => {
    saveBasket({ R01: 1 }, NOW)

    expect(loadBasket(NOW + BASKET_TTL_MS - 1)).toEqual({ R01: 1 })
  })

  it('forgets a basket older than 7 days', () => {
    saveBasket({ R01: 1 }, NOW)

    expect(loadBasket(NOW + BASKET_TTL_MS + 1)).toEqual({})
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('starts empty when nothing is saved', () => {
    expect(loadBasket(NOW)).toEqual({})
  })

  it.each([
    ['not JSON', '{oops'],
    ['an unknown version', JSON.stringify({ version: 99, items: { R01: 1 }, saved_at: '2026-11-28T10:00:00Z' })],
    ['a negative quantity', JSON.stringify({ version: 1, items: { R01: -2 }, saved_at: '2026-11-28T10:00:00Z' })],
    ['a fractional quantity', JSON.stringify({ version: 1, items: { R01: 1.5 }, saved_at: '2026-11-28T10:00:00Z' })],
    ['more than 100 items', JSON.stringify({ version: 1, items: { R01: 101 }, saved_at: '2026-11-28T10:00:00Z' })],
    ['a missing date', JSON.stringify({ version: 1, items: { R01: 1 } })],
    ['a code that is not a product code', JSON.stringify({ version: 1, items: { 'R01,X99': 1 }, saved_at: '2026-11-28T10:00:00Z' })],
    ['a list instead of quantities by code', JSON.stringify({ version: 1, items: [2], saved_at: '2026-11-28T10:00:00Z' })],
  ])('discards saved data with %s instead of crashing', (_case, raw) => {
    localStorage.setItem(KEY, raw)

    expect(loadBasket(NOW)).toEqual({})
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('removes the saved basket when it is emptied', () => {
    saveBasket({ R01: 1 }, NOW)
    saveBasket({}, NOW)

    expect(localStorage.getItem(KEY)).toBeNull()
  })

  // Browsers can block site storage (privacy settings) or run out of space: the shop must still work.
  it('starts with an empty basket instead of crashing when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError')
    })

    expect(loadBasket(NOW)).toEqual({})
  })

  it('keeps working when the basket cannot be saved', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })

    expect(() => saveBasket({ R01: 1 }, NOW)).not.toThrow()
  })

  it('discards a basket dated in the future, which would otherwise never expire', () => {
    saveBasket({ R01: 1 }, NOW + 24 * 60 * 60 * 1000)

    expect(loadBasket(NOW)).toEqual({})
  })
})
