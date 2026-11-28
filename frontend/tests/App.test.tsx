import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { quoteBasket } from '../src/api/basket'
import { getDeliveryTiers, getOffers, getProducts } from '../src/api/catalogue'
import type { BasketQuote } from '../src/api/types'

// Components only talk to src/api, so replacing that module is enough (decision D26).
vi.mock('../src/api/catalogue')
vi.mock('../src/api/basket')

const twoReds: BasketQuote = {
  lines: [{ code: 'R01', name: 'Red Widget', quantity: 2, unit_price: '32.95', line_total: '65.90' }],
  discounts: [{ name: 'Red Widget: buy one, get the second half price', amount: '16.48' }],
  subtotal: '65.90',
  discount: '16.48',
  delivery: '4.95',
  total: '54.37',
}

function quoteFor(codes: string[]): BasketQuote {
  if (codes.join() === 'R01,R01') return twoReds
  const reds = codes.length
  return {
    ...twoReds,
    lines: [{ code: 'R01', name: 'Red Widget', quantity: reds, unit_price: '32.95', line_total: (32.95 * reds).toFixed(2) }],
    discounts: [],
    discount: '0.00',
    total: (32.95 * reds + 4.95).toFixed(2),
  }
}

beforeEach(() => {
  localStorage.clear()
  vi.mocked(getProducts).mockResolvedValue([
    { code: 'B01', name: 'Blue Widget', price: '7.95' },
    { code: 'G01', name: 'Green Widget', price: '24.95' },
    { code: 'R01', name: 'Red Widget', price: '32.95' },
  ])
  vi.mocked(getDeliveryTiers).mockResolvedValue([
    { min_order_total: '0.00', cost: '4.95' },
    { min_order_total: '50.00', cost: '2.95' },
    { min_order_total: '90.00', cost: '0.00' },
  ])
  vi.mocked(getOffers).mockResolvedValue([
    { name: 'Red Widget: buy one, get the second half price', type: 'buy_one_get_one_discounted', product_code: 'R01', discount_percent: 50 },
  ])
  vi.mocked(quoteBasket).mockImplementation(async (codes) => quoteFor(codes))
})

describe('the shop page', () => {
  it('shows the products with their prices', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Red Widget' })).toBeInTheDocument()
    expect(screen.getByText('$32.95')).toBeInTheDocument()
    expect(screen.getByText('$24.95')).toBeInTheDocument()
    expect(screen.getByText('$7.95')).toBeInTheDocument()
  })

  it('explains delivery before anything is in the basket', async () => {
    render(<App />)

    expect(await screen.findByText(/\$4\.95 on orders under \$50/)).toBeInTheDocument()
    expect(screen.getByText(/\$2\.95 under \$90/)).toBeInTheDocument()
    expect(screen.getByText(/free from \$90/)).toBeInTheDocument()
  })

  it('marks the product that has an offer', async () => {
    render(<App />)

    const redCard = (await screen.findByRole('heading', { name: 'Red Widget' })).closest('article')!
    expect(within(redCard).getByText('Second one half price')).toBeInTheDocument()
  })

  it('opens the basket when a widget is added, and shows the API’s total', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Add Red Widget to basket' }))
    await user.click(screen.getByRole('button', { name: 'Add Red Widget to basket' }))

    const basket = await screen.findByRole('dialog', { name: 'Your basket' })
    await waitFor(() => expect(quoteBasket).toHaveBeenLastCalledWith(['R01', 'R01'], expect.any(AbortSignal)))
    expect(await within(basket).findByText('$54.37')).toBeInTheDocument()
    expect(within(basket).getByText('−$16.48')).toBeInTheDocument()
  })

  it('shows the item count on the basket button', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Add Red Widget to basket' }))
    await user.keyboard('{Escape}')

    expect(screen.getByRole('button', { name: 'Open basket, 1 item' })).toBeInTheDocument()
  })

  it('changes quantities with − and +, and empties with Clear basket', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Add Red Widget to basket' }))
    const basket = await screen.findByRole('dialog', { name: 'Your basket' })

    await user.click(within(basket).getByRole('button', { name: 'Add one Red Widget' }))
    await waitFor(() => expect(quoteBasket).toHaveBeenLastCalledWith(['R01', 'R01'], expect.any(AbortSignal)))

    await user.click(within(basket).getByRole('button', { name: 'Remove one Red Widget' }))
    await waitFor(() => expect(quoteBasket).toHaveBeenLastCalledWith(['R01'], expect.any(AbortSignal)))

    await user.click(within(basket).getByRole('button', { name: 'Clear basket' }))
    expect(within(basket).getByText('Your basket is empty.')).toBeInTheDocument()
  })

  it('does not call the API for an empty basket', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Open basket, 0 items' }))

    expect(await screen.findByText('Your basket is empty.')).toBeInTheDocument()
    expect(quoteBasket).not.toHaveBeenCalled()
  })

  it('closes the basket with Escape and returns focus to where it was', async () => {
    const user = userEvent.setup()
    render(<App />)
    const opener = await screen.findByRole('button', { name: 'Open basket, 0 items' })

    await user.click(opener)
    expect(screen.getByRole('dialog', { name: 'Your basket' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('keeps the basket and explains what to do when pricing fails', async () => {
    vi.mocked(quoteBasket).mockRejectedValue(new Error('down'))
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Add Red Widget to basket' }))

    const basket = await screen.findByRole('dialog', { name: 'Your basket' })
    expect(await within(basket).findByRole('alert')).toHaveTextContent('Can’t reach the shop')
    expect(within(basket).getByText('Red Widget')).toBeInTheDocument()
  })

  it('restores the basket saved on an earlier visit', async () => {
    localStorage.setItem('acme-basket', JSON.stringify({ version: 1, items: { R01: 2 }, saved_at: new Date().toISOString() }))
    render(<App />)

    expect(await screen.findByRole('button', { name: 'Open basket, 2 items' })).toBeInTheDocument()
  })

  it('stops adding at 100 items, the most one basket can hold', async () => {
    localStorage.setItem('acme-basket', JSON.stringify({ version: 1, items: { B01: 100 }, saved_at: new Date().toISOString() }))
    render(<App />)

    expect(await screen.findByRole('button', { name: 'Add Red Widget to basket' })).toBeDisabled()
  })

  it('shows a way to retry when the products cannot be loaded', async () => {
    vi.mocked(getProducts).mockRejectedValueOnce(new Error('down'))
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Red Widget' })).toBeInTheDocument()
  })

  it('lets the shopper try again when pricing fails', async () => {
    vi.mocked(quoteBasket).mockRejectedValueOnce(new Error('down'))
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Add Red Widget to basket' }))
    const basket = await screen.findByRole('dialog', { name: 'Your basket' })

    await user.click(await within(basket).findByRole('button', { name: 'Try again' }))

    expect(await within(basket).findByText('$37.90')).toBeInTheDocument()
    expect(within(basket).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows a saved basket consistently while the products are still loading', async () => {
    vi.mocked(getProducts).mockReturnValue(new Promise(() => {})) // never answers
    localStorage.setItem('acme-basket', JSON.stringify({ version: 1, items: { R01: 2 }, saved_at: new Date().toISOString() }))
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Open basket, 2 items' }))

    const basket = screen.getByRole('dialog', { name: 'Your basket' })
    expect(within(basket).queryByText('Your basket is empty.')).not.toBeInTheDocument()
    expect(within(basket).getByText('R01')).toBeInTheDocument()
    expect(quoteBasket).not.toHaveBeenCalled() // prices wait until the catalogue is known
  })

  it('drops a saved product the shop no longer sells before pricing', async () => {
    localStorage.setItem('acme-basket', JSON.stringify({ version: 1, items: { R01: 1, X99: 2 }, saved_at: new Date().toISOString() }))
    render(<App />)

    expect(await screen.findByRole('button', { name: 'Open basket, 1 item' })).toBeInTheDocument()
    await waitFor(() => expect(quoteBasket).toHaveBeenCalledWith(['R01'], expect.any(AbortSignal)))
    expect(vi.mocked(quoteBasket).mock.calls.every(([codes]) => !codes.includes('X99'))).toBe(true)
  })

  it('explains in the basket why prices are missing when the products cannot be loaded', async () => {
    vi.mocked(getProducts).mockRejectedValue(new Error('down'))
    localStorage.setItem('acme-basket', JSON.stringify({ version: 1, items: { R01: 2 }, saved_at: new Date().toISOString() }))
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Open basket, 2 items' }))

    const basket = screen.getByRole('dialog', { name: 'Your basket' })
    expect(await within(basket).findByRole('alert')).toHaveTextContent('Can’t reach the shop')
    expect(within(basket).getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

