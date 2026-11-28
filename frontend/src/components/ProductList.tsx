import type { Offer, Product } from '../api/types'
import { ProductCard } from './ProductCard'

interface Props {
  products: Product[]
  offers: Offer[]
  canAdd: boolean
  onAdd: (code: string) => void
}

export function ProductList({ products, offers, canAdd, onAdd }: Props) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard
          key={product.code}
          product={product}
          offer={offers.find((o) => o.product_code === product.code)}
          disabled={!canAdd}
          onAdd={onAdd}
        />
      ))}
    </div>
  )
}

export function ProductListSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-80 animate-pulse rounded-2xl border border-line bg-white motion-reduce:animate-none" />
      ))}
    </div>
  )
}
