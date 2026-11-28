import { MAX_ITEMS, itemCount, type Quantities } from './basket'
import { logger } from './logger'

const KEY = 'acme-basket'
const VERSION = 1

/** A saved basket is forgotten 7 days after it last changed (decision D29). */
export const BASKET_TTL_MS = 7 * 24 * 60 * 60 * 1000

/** A clock a little ahead is fine; a date further in the future would mean the basket never expires. */
const CLOCK_SKEW_MS = 60 * 1000

interface SavedBasket {
  version: number
  items: Quantities
  saved_at: string
}

/**
 * Saves only codes and quantities, never prices: on load the basket is priced again by the API,
 * so a shopper never sees an old price. If the browser blocks storage or it is full, the basket
 * simply isn't saved — the shop keeps working.
 */
export function saveBasket(items: Quantities, now: number = Date.now()): void {
  try {
    if (Object.keys(items).length === 0) {
      localStorage.removeItem(KEY)
      return
    }
    const saved: SavedBasket = { version: VERSION, items, saved_at: new Date(now).toISOString() }
    localStorage.setItem(KEY, JSON.stringify(saved))
  } catch (error) {
    logger.warn('basket.not_saved', { reason: String(error) })
  }
}

/** The saved basket, or an empty one if there is none, it expired, the data is unreadable, or storage is blocked. */
export function loadBasket(now: number = Date.now()): Quantities {
  let raw: string | null
  try {
    raw = localStorage.getItem(KEY)
  } catch (error) {
    logger.warn('basket.not_restored', { reason: String(error) })
    return {}
  }
  if (raw === null) return {}

  const saved = parse(raw)
  if (saved === null) {
    logger.warn('basket.discarded', { reason: 'unreadable saved basket' })
    forget()
    return {}
  }

  const age = now - Date.parse(saved.saved_at)
  if (age < -CLOCK_SKEW_MS) {
    logger.warn('basket.discarded', { reason: 'saved in the future', saved_at: saved.saved_at })
    forget()
    return {}
  }

  if (age > BASKET_TTL_MS) {
    logger.info('basket.expired', { saved_at: saved.saved_at })
    forget()
    return {}
  }

  logger.info('basket.restored', { items: saved.items })
  return saved.items
}

function forget(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Storage became unavailable: nothing to clean up.
  }
}

function parse(raw: string): SavedBasket | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }

  if (typeof data !== 'object' || data === null) return null
  const { version, items, saved_at } = data as Partial<SavedBasket>

  if (version !== VERSION || typeof saved_at !== 'string' || Number.isNaN(Date.parse(saved_at))) return null
  if (typeof items !== 'object' || items === null || Array.isArray(items)) return null

  // Codes look like R01: anything else (e.g. a comma, which would split into two codes) was not saved by us.
  const codesValid = Object.keys(items).every((code) => /^[A-Z0-9]{1,16}$/.test(code))
  const valid = codesValid && Object.values(items).every((q) => Number.isInteger(q) && q > 0)

  return valid && itemCount(items) <= MAX_ITEMS ? { version, items, saved_at } : null
}
