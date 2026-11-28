import { MAX_ITEMS, itemCount, type Quantities } from '../lib/basket'

export type BasketAction =
  | { type: 'add'; code: string }
  | { type: 'removeOne'; code: string }
  | { type: 'clear' }
  | { type: 'retainOnly'; codes: string[] }

/** Pure: (current quantities, action) → new quantities. "+" in the basket is the same as "add". */
export function basketReducer(state: Quantities, action: BasketAction): Quantities {
  switch (action.type) {
    case 'add':
      if (itemCount(state) >= MAX_ITEMS) return state
      return { ...state, [action.code]: (state[action.code] ?? 0) + 1 }

    case 'removeOne': {
      const { [action.code]: current = 0, ...rest } = state
      return current > 1 ? { ...rest, [action.code]: current - 1 } : rest
    }

    case 'clear':
      return {}

    case 'retainOnly': {
      const kept = Object.entries(state).filter(([code]) => action.codes.includes(code))
      // Same object when nothing changed, so React doesn't re-render or re-save for nothing.
      return kept.length === Object.keys(state).length ? state : Object.fromEntries(kept)
    }
  }
}
