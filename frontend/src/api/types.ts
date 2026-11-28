// Mirrors the API JSON in docs/design/06-api.md (snake_case, decision D28).

/** Money as the API sends it: dollars with exactly two decimals, e.g. "32.95" (decision D34). */
export type Dollars = string

export interface Product {
  code: string
  name: string
  price: Dollars
}

export interface DeliveryTier {
  /** Orders worth at least this much (after discounts) pay `cost`. */
  min_order_total: Dollars
  cost: Dollars
}

/** The kinds of offer the API knows (backend App\Enums\OfferType). */
export type OfferType = 'buy_one_get_one_discounted'

export interface Offer {
  name: string
  type: OfferType
  product_code: string
  discount_percent: number
}

export interface QuoteLine {
  code: string
  name: string
  quantity: number
  unit_price: Dollars
  line_total: Dollars
}

export interface AppliedDiscount {
  name: string
  amount: Dollars
}

export interface BasketQuote {
  lines: QuoteLine[]
  discounts: AppliedDiscount[]
  subtotal: Dollars
  discount: Dollars
  delivery: Dollars
  total: Dollars
}
