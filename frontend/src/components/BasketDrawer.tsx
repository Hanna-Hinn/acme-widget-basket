import { useEffect, useRef } from 'react'
import type { ApiError } from '../api/errors'
import type { BasketQuote, Product } from '../api/types'
import type { Quantities } from '../lib/basket'
import { BasketLine } from './BasketLine'
import { EmptyBasket } from './EmptyBasket'
import { PriceSummary } from './PriceSummary'

interface Props {
  quantities: Quantities
  count: number
  products: Product[]
  quote?: BasketQuote
  loading: boolean
  error?: ApiError
  canAdd: boolean
  deliveryNote?: string
  onAdd: (code: string) => void
  onRemove: (code: string) => void
  onRetry: () => void
  onClear: () => void
  onClose: () => void
}

/** The basket, sliding in from the right. Closes with ✕, "Keep shopping", a click outside, or Escape. */
export function BasketDrawer(props: Props) {
  const { quantities, count, products, quote, loading, error, canAdd, deliveryNote, onAdd, onRemove, onRetry, onClear, onClose } = props
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButton.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // Lines come from the basket itself, so the count and the list always agree — even before the
  // catalogue has loaded (then the code stands in for the name, and prices wait).
  const codes = Object.keys(quantities).sort()
  const nameOf = (code: string) => products.find((p) => p.code === code)?.name ?? code
  const lineTotal = (code: string) => quote?.lines.find((l) => l.code === code)?.line_total

  return (
    <div className="fixed inset-0 z-10">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="basket-title"
        className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl sm:w-[26rem] animate-[slide-in_180ms_ease-out] motion-reduce:animate-none"
      >
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 id="basket-title" className="text-xl font-semibold">
            Your basket
          </h2>
          <span className="ml-2 flex-1 text-muted tabular-nums">{count > 0 ? `${count} ${count === 1 ? 'item' : 'items'}` : ''}</span>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Close basket"
            className="grid size-9 place-items-center rounded-full text-xl hover:bg-paper focus-visible:outline-3 focus-visible:outline-ink"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6">
          {codes.length === 0 ? (
            <EmptyBasket deliveryNote={deliveryNote} />
          ) : (
            <ul className="divide-y divide-line">
              {codes.map((code) => (
                <BasketLine
                  key={code}
                  code={code}
                  name={nameOf(code)}
                  quantity={quantities[code]}
                  lineTotal={lineTotal(code)}
                  canAdd={canAdd}
                  onAdd={onAdd}
                  onRemove={onRemove}
                />
              ))}
            </ul>
          )}
        </div>

        <footer className="border-t border-line px-6 py-5">
          {error && (
            <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-widget-red/10 px-3 py-2 text-sm text-widget-red">
              <span>{error.message}</span>
              <button type="button" onClick={onRetry} className="shrink-0 rounded-md px-2 py-1 font-semibold underline focus-visible:outline-2 focus-visible:outline-widget-red">
                Try again
              </button>
            </div>
          )}
          {codes.length > 0 && quote && <PriceSummary quote={quote} stale={loading} />}

          <div className="mt-5 flex gap-3">
            {count > 0 && (
              <button type="button" onClick={onClear} className="rounded-xl border border-line px-4 py-3 font-medium hover:border-ink focus-visible:outline-3 focus-visible:outline-ink">
                Clear basket
              </button>
            )}
            <button type="button" onClick={onClose} className="flex-1 rounded-xl bg-ink px-4 py-3 font-semibold text-white hover:bg-ink/85 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink">
              Keep shopping
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
