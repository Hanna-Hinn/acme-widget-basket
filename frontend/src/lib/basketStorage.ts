import { logger } from './logger'

/** product code → quantity */
export type Quantities = Record<string, number>

const KEY = 'acme-basket'
const VERSION = 1
const MAX_ITEMS = 100

/** A saved basket is forgotten 7 days after it last changed (decision D29). */
export const BASKET_TTL_MS = 7 * 24 * 60 * 60 * 1000

interface SavedBasket {
  version: number
  items: Quantities
  saved_at: string
}

/**
 * Saves only codes and quantities, never prices: on load the basket is priced again by the API,
 * so a shopper never sees an old price.
 */
export function saveBasket(items: Quantities, now: number = Date.now()): void {
  if (Object.keys(items).length === 0) {
    localStorage.removeItem(KEY)
    return
  }

  const saved: SavedBasket = { version: VERSION, items, saved_at: new Date(now).toISOString() }
  localStorage.setItem(KEY, JSON.stringify(saved))
}

/** The saved basket, or an empty one if there is none, it expired, or the data is unreadable. */
export function loadBasket(now: number = Date.now()): Quantities {
  const raw = localStorage.getItem(KEY)
  if (raw === null) return {}

  const saved = parse(raw)
  if (saved === null) {
    logger.warn('basket.discarded', { reason: 'unreadable saved basket' })
    localStorage.removeItem(KEY)
    return {}
  }

  if (now - Date.parse(saved.saved_at) > BASKET_TTL_MS) {
    logger.info('basket.expired', { saved_at: saved.saved_at })
    localStorage.removeItem(KEY)
    return {}
  }

  logger.info('basket.restored', { items: saved.items })
  return saved.items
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
  if (typeof items !== 'object' || items === null) return null

  const quantities = Object.values(items)
  const valid = quantities.every((q) => Number.isInteger(q) && q > 0)
  const total = quantities.reduce((sum, q) => sum + q, 0)

  return valid && total <= MAX_ITEMS ? { version, items, saved_at } : null
}
