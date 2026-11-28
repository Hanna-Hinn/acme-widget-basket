import type { BasketQuote } from '../api/types'
import { formatMoney } from '../lib/money'

/** Subtotal, each discount, delivery and total — exactly as the API worked them out. */
export function PriceSummary({ quote, stale }: { quote: BasketQuote; stale: boolean }) {
  return (
    <dl className={`grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 transition-opacity ${stale ? 'opacity-50' : ''}`}>
      <dt className="text-muted">Subtotal</dt>
      <dd className="text-right tabular-nums">{formatMoney(quote.subtotal)}</dd>

      {quote.discounts.map((discount) => (
        <div key={discount.name} className="contents">
          <dt className="text-muted">{discount.name}</dt>
          <dd className="text-right tabular-nums">−{formatMoney(discount.amount)}</dd>
        </div>
      ))}

      <dt className="text-muted">Delivery</dt>
      <dd className="text-right tabular-nums">{Number(quote.delivery) === 0 ? 'Free' : formatMoney(quote.delivery)}</dd>

      <div className="col-span-2 my-1 border-t border-line" aria-hidden="true" />
      <dt className="text-lg font-semibold">Total</dt>
      <dd className="text-right text-lg font-semibold tabular-nums" aria-live="polite">
        {formatMoney(quote.total)}
      </dd>
    </dl>
  )
}
