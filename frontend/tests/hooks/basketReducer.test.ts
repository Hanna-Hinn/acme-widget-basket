import { describe, expect, it } from 'vitest'
import { MAX_ITEMS, basketReducer, toCodes } from '../../src/hooks/basketReducer'

describe('basketReducer', () => {
  it('adds a product', () => {
    expect(basketReducer({}, { type: 'add', code: 'R01' })).toEqual({ R01: 1 })
    expect(basketReducer({ R01: 1 }, { type: 'add', code: 'R01' })).toEqual({ R01: 2 })
  })

  it('removes one with decrement, and drops the line at zero', () => {
    expect(basketReducer({ R01: 2 }, { type: 'decrement', code: 'R01' })).toEqual({ R01: 1 })
    expect(basketReducer({ R01: 1, B01: 1 }, { type: 'decrement', code: 'R01' })).toEqual({ B01: 1 })
  })

  it('clears everything', () => {
    expect(basketReducer({ R01: 2, B01: 1 }, { type: 'clear' })).toEqual({})
  })

  it(`never holds more than ${MAX_ITEMS} items (the API's limit)`, () => {
    const full = { R01: 60, B01: 40 }

    expect(basketReducer(full, { type: 'add', code: 'G01' })).toBe(full)
  })

  it('keeps only codes the shop still sells', () => {
    expect(basketReducer({ R01: 2, X99: 3 }, { type: 'retainOnly', codes: ['R01', 'G01', 'B01'] })).toEqual({ R01: 2 })
  })

  it('turns quantities into the list of codes the API expects', () => {
    expect(toCodes({ R01: 2, B01: 1 })).toEqual(['R01', 'R01', 'B01'])
  })
})
