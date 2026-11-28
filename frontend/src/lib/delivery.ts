import type { DeliveryTier } from '../api/types'
import { formatMoney } from './money'

/** "$50.00" → "$50" for thresholds; prices keep their cents. */
function threshold(dollars: string): string {
  return formatMoney(dollars).replace(/\.00$/, '')
}

/** "Delivery: $4.95 on orders under $50, $2.95 under $90, free from $90." — built from the tiers in the database. */
export function describeDelivery(tiers: DeliveryTier[]): string {
  if (tiers.length === 0) return ''
  const sorted = [...tiers].sort((a, b) => Number(a.min_order_total) - Number(b.min_order_total))

  const parts = sorted.map((tier, i) => {
    const next = sorted[i + 1]
    const cost = Number(tier.cost) === 0 ? 'free' : formatMoney(tier.cost)
    if (!next) return `${cost} from ${threshold(tier.min_order_total)}`
    return i === 0 ? `${cost} on orders under ${threshold(next.min_order_total)}` : `${cost} under ${threshold(next.min_order_total)}`
  })

  return `Delivery: ${parts.join(', ')}.`
}
