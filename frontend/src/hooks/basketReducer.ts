import type { Quantities } from '../lib/basketStorage'

/** The API accepts at most 100 items per basket, so the UI never builds a bigger one. */
export const MAX_ITEMS = 100

export type BasketAction =
  | { type: 'add'; code: string }
  | { type: 'decrement'; code: string }
  | { type: 'clear' }
  | { type: 'retainOnly'; codes: string[] }

export function itemCount(quantities: Quantities): number {
  return Object.values(quantities).reduce((sum, q) => sum + q, 0)
}

/** Pure: (current quantities, action) → new quantities. "+" in the basket is the same as "add". */
export function basketReducer(state: Quantities, action: BasketAction): Quantities {
  switch (action.type) {
    case 'add':
      if (itemCount(state) >= MAX_ITEMS) return state
      return { ...state, [action.code]: (state[action.code] ?? 0) + 1 }

    case 'decrement': {
      const { [action.code]: current = 0, ...rest } = state
      return current > 1 ? { ...rest, [action.code]: current - 1 } : rest
    }

    case 'clear':
      return {}

    case 'retainOnly': {
      const kept = Object.entries(state).filter(([code]) => action.codes.includes(code))
      // Same object when nothing changed, so React doesn't re-render or re-price for nothing.
      return kept.length === Object.keys(state).length ? state : Object.fromEntries(kept)
    }
  }
}

/** { R01: 2, B01: 1 } → ["R01", "R01", "B01"]: one entry per item, as POST /api/basket/quote expects. */
export function toCodes(quantities: Quantities): string[] {
  return Object.entries(quantities).flatMap(([code, quantity]) => Array<string>(quantity).fill(code))
}
