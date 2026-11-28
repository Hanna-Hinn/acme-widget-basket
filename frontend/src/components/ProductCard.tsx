import type { Offer, Product } from '../api/types'
import { formatMoney } from '../lib/money'
import { describeOffer } from '../lib/offers'
import { widgetColour } from '../lib/widgetColour'
import { WidgetMark } from './WidgetMark'

interface Props {
  product: Product
  offer?: Offer
  disabled: boolean
  onAdd: (code: string) => void
}

export function ProductCard({ product, offer, disabled, onAdd }: Props) {
  return (
    <article className="flex flex-col rounded-2xl border border-line bg-white p-6">
      <WidgetMark code={product.code} className="mb-6 size-24 self-start" />

      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-xl font-semibold">{product.name}</h3>
        <span className="text-sm text-muted">{product.code}</span>
      </div>

      <p className="mt-1 text-3xl font-semibold tabular-nums">{formatMoney(product.price)}</p>

      <p className={`mt-3 min-h-6 text-sm font-medium ${widgetColour(product.code)}`}>{offer ? describeOffer(offer) : ''}</p>

      <button
        type="button"
        onClick={() => onAdd(product.code)}
        disabled={disabled}
        aria-label={`Add ${product.name} to basket`}
        className="mt-6 rounded-xl bg-ink px-4 py-3 font-semibold text-white transition-colors hover:bg-ink/85 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-muted/40"
      >
        Add to basket
      </button>
    </article>
  )
}
