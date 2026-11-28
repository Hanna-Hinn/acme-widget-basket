import type { Dollars } from '../api/types'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** "54.37" (as the API sends it) → "$54.37". Display only: the browser never calculates prices. */
export function formatMoney(dollars: Dollars): string {
  return usd.format(Number(dollars))
}
