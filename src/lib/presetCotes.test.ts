import { describe, expect, it } from 'vitest'
import {
  cahe2026,
  vivAsia2027,
  vivEurope2026,
  vivMea2025,
} from '@/presets'
import {
  cotesConfirmationMessage,
  presetNeedsCotesConfirmation,
} from '@/lib/presetCotes'

describe('bug9: CAHE null + bandeau cotes', () => {
  it('CAHE : hauteurs null → confirmation requise', () => {
    expect(cahe2026.backWall.height).toBeUndefined()
    expect(cahe2026.sideWall.height).toBeUndefined()
    expect(presetNeedsCotesConfirmation(cahe2026)).toBe(true)
    expect(cotesConfirmationMessage(cahe2026)).toMatch(/à confirmer/i)
  })

  it('Asia / Europe / MEA : cotes documentées', () => {
    expect(presetNeedsCotesConfirmation(vivAsia2027)).toBe(false)
    expect(presetNeedsCotesConfirmation(vivEurope2026)).toBe(false)
    expect(presetNeedsCotesConfirmation(vivMea2025)).toBe(false)
  })
})
