import { describe, expect, it } from 'vitest'
import { pdfPageFitScale } from '@/lib/assets'

describe('PDF raster pleine page (pas de crop 4096²)', () => {
  it('conserve le ratio A4 portrait sous le plafond', () => {
    // points PDF A4 ≈ 595×842
    const scale = pdfPageFitScale(595.28, 841.89, 4096)
    const w = 595.28 * scale
    const h = 841.89 * scale
    expect(Math.max(w, h)).toBeLessThanOrEqual(4096 + 0.01)
    expect(w / h).toBeCloseTo(595.28 / 841.89, 5)
  })

  it('ne force pas scale ≥ 1 sur grande page (évite crop)', () => {
    const scale = pdfPageFitScale(8000, 6000, 4096)
    expect(scale).toBeLessThan(1)
    expect(8000 * scale).toBeCloseTo(4096, 5)
    expect(6000 * scale).toBeCloseTo(3072, 5)
  })

  it('paysage large : pas de carré 4096×4096', () => {
    const scale = pdfPageFitScale(1200, 600, 4096)
    const w = 1200 * scale
    const h = 600 * scale
    expect(w).toBeCloseTo(4096, 0)
    expect(h).toBeCloseTo(2048, 0)
    expect(w).not.toBe(h)
  })
})
