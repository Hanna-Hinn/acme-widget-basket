import { forwardRef } from 'react'

interface Props {
  count: number
  onClick: () => void
}

/** The basket icon in the header, with the number of items as a badge. */
export const BasketButton = forwardRef<HTMLButtonElement, Props>(function BasketButton({ count, onClick }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={`Open basket, ${count} ${count === 1 ? 'item' : 'items'}`}
      className="relative grid size-12 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M3 9h18l-2 11H5L3 9Z" />
        <path d="M8 9l4-6 4 6" />
      </svg>
      {count > 0 && (
        <span className="absolute -top-1 -right-1 grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs font-semibold text-white tabular-nums">
          {count}
        </span>
      )}
    </button>
  )
})
