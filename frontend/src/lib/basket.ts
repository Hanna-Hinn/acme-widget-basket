/** product code → quantity, e.g. { R01: 2, B01: 1 } */
export type Quantities = Record<string, number>

/** The API accepts at most 100 items per basket, so the UI never builds or restores a bigger one. */
export const MAX_ITEMS = 100

export function itemCount(quantities: Quantities): number {
  return Object.values(quantities).reduce((sum, q) => sum + q, 0)
}

/** { R01: 2, B01: 1 } → ["R01", "R01", "B01"]: one entry per item, as POST /api/basket/quote expects. */
export function toCodes(quantities: Quantities): string[] {
  return Object.entries(quantities).flatMap(([code, quantity]) => Array<string>(quantity).fill(code))
}
