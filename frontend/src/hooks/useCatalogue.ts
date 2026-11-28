import { getDeliveryTiers, getOffers, getProducts } from '../api/catalogue'
import { useApiResource } from './useApiResource'

// Three independent reads (decision D31): if offers fail, products and prices still work.
export const useProducts = () => useApiResource(getProducts)
export const useDeliveryTiers = () => useApiResource(getDeliveryTiers)
export const useOffers = () => useApiResource(getOffers)
