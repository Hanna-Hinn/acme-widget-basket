import type { Offer } from '../api/types'

/** A short badge for a product card, chosen by the offer's type. */
export function describeOffer(offer: Offer): string {
  if (offer.type === 'buy_one_get_one_discounted') {
    if (offer.discount_percent === 50) return 'Second one half price'
    if (offer.discount_percent === 100) return 'Second one free'
    return `Second one ${offer.discount_percent}% off`
  }
  return offer.name
}
