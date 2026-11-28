import { expect, test, type Locator, type Page } from '@playwright/test'

// The real stack: React in Chromium → Vite proxy → Laravel → a freshly seeded SQLite database.

const NAMES = { R01: 'Red Widget', G01: 'Green Widget', B01: 'Blue Widget' } as const
type Code = keyof typeof NAMES

const basket = (page: Page): Locator => page.getByRole('dialog', { name: 'Your basket' })
const total = (dialog: Locator): Locator => dialog.locator('[aria-live="polite"]')

/** Clicks "Add to basket" for each code. Adding opens the basket, so close it again each time. */
async function add(page: Page, codes: Code[]): Promise<void> {
  for (const code of codes) {
    await page.getByRole('button', { name: `Add ${NAMES[code]} to basket` }).click()
    await expect(basket(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(basket(page)).toBeHidden()
  }
}

async function openBasket(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /^Open basket/ }).click()
  return basket(page)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

// The example baskets from the brief.
const EXAMPLES: [Code[], string][] = [
  [['B01', 'G01'], '$37.85'],
  [['R01', 'R01'], '$54.37'],
  [['R01', 'G01'], '$60.85'],
  [['B01', 'B01', 'R01', 'R01', 'R01'], '$98.27'],
]

for (const [codes, expected] of EXAMPLES) {
  test(`prices ${codes.join(', ')} at ${expected}`, async ({ page }) => {
    await add(page, codes)

    await expect(total(await openBasket(page))).toHaveText(expected)
  })
}

test('shows the half-price offer and free delivery on the brief’s biggest basket', async ({ page }) => {
  await add(page, ['B01', 'B01', 'R01', 'R01', 'R01'])
  const dialog = await openBasket(page)

  await expect(dialog.getByText('Red Widget: buy one, get the second half price')).toBeVisible()
  await expect(dialog.getByText('−$16.48')).toBeVisible()
  await expect(dialog.getByText('Free', { exact: true })).toBeVisible()
  await expect(total(dialog)).toHaveText('$98.27')
})

test('opens the basket when a widget is added', async ({ page }) => {
  await page.getByRole('button', { name: 'Add Red Widget to basket' }).click()

  await expect(basket(page)).toBeVisible()
  await expect(total(basket(page))).toHaveText('$37.90') // $32.95 + $4.95 delivery
})

test('empties the basket when the last item is removed', async ({ page }) => {
  await page.getByRole('button', { name: 'Add Red Widget to basket' }).click()

  await basket(page).getByRole('button', { name: 'Remove one Red Widget' }).click()

  await expect(basket(page).getByText('Your basket is empty.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open basket, 0 items', includeHidden: true })).toHaveCount(1)
})

test('keeps the basket after a page reload', async ({ page }) => {
  await add(page, ['R01', 'R01'])

  await page.reload()

  await expect(page.getByRole('button', { name: 'Open basket, 2 items' })).toBeVisible()
  await expect(total(await openBasket(page))).toHaveText('$54.37')
})

test('the API rejects an unknown product code with a clear message', async ({ request }) => {
  const response = await request.post('/api/basket/quote', { data: { codes: ['X99'] } })

  expect(response.status()).toBe(422)
  expect((await response.json()).message).toBe('Unknown product code: X99.')
})
