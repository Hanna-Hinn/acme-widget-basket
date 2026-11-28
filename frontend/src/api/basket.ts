import { http } from './http'
import type { BasketQuote } from './types'

/** Prices a basket on the server: one code per item, e.g. ["R01", "R01"]. The browser never calculates. */
export async function quoteBasket(codes: string[], signal?: AbortSignal): Promise<BasketQuote> {
  return (await http.post<{ data: BasketQuote }>('/basket/quote', { codes }, { signal })).data.data
}
