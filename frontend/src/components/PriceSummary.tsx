import type { BasketQuote } from '../api/types'
import { formatMoney } from '../lib/money'

const row = 'flex items-baseline justify-between gap-4'

/** Subtotal, each discount, delivery and total — exactly as the API worked them out. */
export function PriceSummary({ quote, stale }: { quote: BasketQuote; stale: boolean }) {
  return (
    // Each term/value pair sits in its own <div>, which is valid inside a <dl>.
    <dl className={`space-y-2 transition-opacity ${stale ? 'opacity-50' : ''}`}>
      <div className={row}>
        <dt className="text-muted">Subtotal</dt>
        <dd className="tabular-nums">{formatMoney(quote.subtotal)}</dd>
      </div>

      {quote.discounts.map((discount, i) => (
        <div key={`${i}-${discount.name}`} className={row}>
          <dt className="text-muted">{discount.name}</dt>
          <dd className="shrink-0 tabular-nums">−{formatMoney(discount.amount)}</dd>
        </div>
      ))}

      <div className={row}>
        <dt className="text-muted">Delivery</dt>
        <dd className="tabular-nums">{Number(quote.delivery) === 0 ? 'Free' : formatMoney(quote.delivery)}</dd>
      </div>

      <div className={`${row} mt-3 border-t border-line pt-3 text-lg font-semibold`}>
        <dt>Total</dt>
        <dd className="tabular-nums" aria-live="polite">
          {formatMoney(quote.total)}
        </dd>
      </div>
    </dl>
  )
}
