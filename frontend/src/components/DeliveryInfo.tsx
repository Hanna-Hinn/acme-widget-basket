import type { DeliveryTier } from '../api/types'
import { describeDelivery } from '../lib/delivery'

export function DeliveryInfo({ tiers }: { tiers: DeliveryTier[] }) {
  if (tiers.length === 0) return null
  return <p className="text-muted">{describeDelivery(tiers)}</p>
}
