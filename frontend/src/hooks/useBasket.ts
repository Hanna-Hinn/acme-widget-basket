import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { MAX_ITEMS, itemCount, toCodes } from '../lib/basket'
import { loadBasket, saveBasket } from '../lib/basketStorage'
import { basketReducer } from './basketReducer'

/** The shopper's basket: quantities by product code, saved in the browser for 7 days (decision D29). */
export function useBasket() {
  const [restored] = useState(() => loadBasket())
  const [quantities, dispatch] = useReducer(basketReducer, restored)

  // Save only real changes: re-saving the restored basket would restart its 7 days on every visit.
  useEffect(() => {
    if (quantities !== restored) saveBasket(quantities)
  }, [quantities, restored])

  const count = itemCount(quantities)

  return {
    quantities,
    codes: useMemo(() => toCodes(quantities), [quantities]),
    count,
    isFull: count >= MAX_ITEMS,
    add: useCallback((code: string) => dispatch({ type: 'add', code }), []),
    removeOne: useCallback((code: string) => dispatch({ type: 'removeOne', code }), []),
    clear: useCallback(() => dispatch({ type: 'clear' }), []),
    retainOnly: useCallback((codes: string[]) => dispatch({ type: 'retainOnly', codes }), []),
  }
}
