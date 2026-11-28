import { http } from './http'
import type { DeliveryTier, Offer, Product } from './types'

export async function getProducts(signal?: AbortSignal): Promise<Product[]> {
  return (await http.get<{ data: Product[] }>('/products', { signal })).data.data
}

export async function getDeliveryTiers(signal?: AbortSignal): Promise<DeliveryTier[]> {
  return (await http.get<{ data: DeliveryTier[] }>('/delivery-tiers', { signal })).data.data
}

export async function getOffers(signal?: AbortSignal): Promise<Offer[]> {
  return (await http.get<{ data: Offer[] }>('/offers', { signal })).data.data
}
