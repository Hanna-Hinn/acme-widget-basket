export function EmptyBasket({ deliveryNote }: { deliveryNote?: string }) {
  return (
    <div className="py-10 text-center">
      <p className="text-lg font-semibold">Your basket is empty.</p>
      <p className="mt-1 text-muted">Add a widget to get started.</p>
      {deliveryNote && <p className="mt-6 text-sm text-muted">{deliveryNote}</p>}
    </div>
  )
}
