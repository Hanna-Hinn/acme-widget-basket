import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { loadBasket, saveBasket } from '../lib/basketStorage'
import { MAX_ITEMS, basketReducer, itemCount, toCodes } from './basketReducer'

/** The shopper's basket: quantities by product code, saved in the browser for 7 days (decision D29). */
export function useBasket() {
  const [quantities, dispatch] = useReducer(basketReducer, undefined, () => loadBasket())

  useEffect(() => saveBasket(quantities), [quantities])

  const count = itemCount(quantities)

  return {
    quantities,
    codes: useMemo(() => toCodes(quantities), [quantities]),
    count,
    isFull: count >= MAX_ITEMS,
    add: useCallback((code: string) => dispatch({ type: 'add', code }), []),
    remove: useCallback((code: string) => dispatch({ type: 'decrement', code }), []),
    clear: useCallback(() => dispatch({ type: 'clear' }), []),
    retainOnly: useCallback((codes: string[]) => dispatch({ type: 'retainOnly', codes }), []),
  }
}
