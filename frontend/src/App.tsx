import { useCallback, useEffect, useRef, useState } from 'react'
import { BasketButton } from './components/BasketButton'
import { BasketDrawer } from './components/BasketDrawer'
import { DeliveryInfo } from './components/DeliveryInfo'
import { ProductList, ProductListSkeleton } from './components/ProductList'
import { WidgetMark } from './components/WidgetMark'
import { useBasket } from './hooks/useBasket'
import { useDeliveryTiers, useOffers, useProducts } from './hooks/useCatalogue'
import { useQuote } from './hooks/useQuote'
import { describeDelivery } from './lib/delivery'

export default function App() {
  const products = useProducts()
  const tiers = useDeliveryTiers()
  const offers = useOffers()
  const basket = useBasket()
  const { quote, loading, error } = useQuote(basket.codes)

  const [basketOpen, setBasketOpen] = useState(false)
  const returnFocusTo = useRef<HTMLElement | null>(null)

  // A saved basket may hold a product the shop no longer sells: drop it once the catalogue is known.
  const { retainOnly } = basket
  useEffect(() => {
    if (products.status === 'success') retainOnly(products.data.map((p) => p.code))
  }, [products.status, products.data, retainOnly])

  const openBasket = useCallback(() => {
    returnFocusTo.current = document.activeElement as HTMLElement | null
    setBasketOpen(true)
  }, [])
  const closeBasket = useCallback(() => setBasketOpen(false), [])

  // Focus goes back to whatever opened the basket, once the page behind is interactive again.
  useEffect(() => {
    if (!basketOpen) returnFocusTo.current?.focus()
  }, [basketOpen])

  const addToBasket = (code: string) => {
    basket.add(code)
    openBasket()
  }

  const deliveryNote = tiers.status === 'success' ? describeDelivery(tiers.data) : undefined

  return (
    <>
      <div inert={basketOpen} className="min-h-screen">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-3">
            <span className="flex -space-x-2" aria-hidden="true">
              <WidgetMark code="R" className="size-6" />
              <WidgetMark code="G" className="size-6" />
              <WidgetMark code="B" className="size-6" />
            </span>
            <h1 className="text-xl font-semibold tracking-tight">Acme Widget Co</h1>
          </div>
          <BasketButton count={basket.count} onClick={openBasket} />
        </header>

        <main className="mx-auto max-w-6xl px-6 pb-20">
          <section aria-labelledby="widgets-title">
            <div className="mb-10 mt-6 max-w-2xl">
              <h2 id="widgets-title" className="text-5xl font-semibold tracking-tight sm:text-6xl">
                Pick your widgets
              </h2>
              {tiers.status === 'success' && <div className="mt-4 text-lg"><DeliveryInfo tiers={tiers.data} /></div>}
            </div>

            {products.status === 'loading' && <ProductListSkeleton />}

            {products.status === 'error' && (
              <div role="alert" className="rounded-2xl border border-line bg-white p-8">
                <p className="font-semibold">The widgets couldn’t be loaded.</p>
                <p className="mt-1 text-muted">{products.error.message}</p>
                <button type="button" onClick={products.retry} className="mt-4 rounded-xl bg-ink px-4 py-3 font-semibold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink">
                  Try again
                </button>
              </div>
            )}

            {products.status === 'success' && (
              <ProductList products={products.data} offers={offers.data ?? []} canAdd={!basket.isFull} onAdd={addToBasket} />
            )}
          </section>
        </main>
      </div>

      {basketOpen && (
        <BasketDrawer
          quantities={basket.quantities}
          products={products.data ?? []}
          quote={quote}
          loading={loading}
          error={error}
          canAdd={!basket.isFull}
          deliveryNote={deliveryNote}
          onAdd={basket.add}
          onRemove={basket.remove}
          onClear={basket.clear}
          onClose={closeBasket}
        />
      )}
    </>
  )
}
