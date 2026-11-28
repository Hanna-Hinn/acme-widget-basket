import type { Dollars } from '../api/types'
import { formatMoney } from '../lib/money'
import { WidgetMark } from './WidgetMark'

interface Props {
  code: string
  name: string
  quantity: number
  lineTotal?: Dollars
  canAdd: boolean
  onAdd: (code: string) => void
  onRemove: (code: string) => void
}

const stepButton =
  'grid size-8 place-items-center rounded-full border border-line text-lg leading-none transition-colors hover:border-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40'

export function BasketLine({ code, name, quantity, lineTotal, canAdd, onAdd, onRemove }: Props) {
  return (
    <li className="flex items-center gap-3 py-4">
      <WidgetMark code={code} className="size-9 shrink-0" />
      <span className="flex-1 font-medium">{name}</span>

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onRemove(code)} aria-label={`Remove one ${name}`} className={stepButton}>
          −
        </button>
        {/* aria-label is ignored on a plain <span>, so the extra words are visually hidden text instead. */}
        <span className="w-6 text-center tabular-nums">
          {quantity}
          <span className="sr-only"> in basket</span>
        </span>
        <button type="button" onClick={() => onAdd(code)} disabled={!canAdd} aria-label={`Add one ${name}`} className={stepButton}>
          +
        </button>
      </div>

      <span className="w-20 text-right tabular-nums">{lineTotal ? formatMoney(lineTotal) : '…'}</span>
    </li>
  )
}
