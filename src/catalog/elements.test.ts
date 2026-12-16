import { describe, expect, it } from 'vitest'
import {
  catalogElements,
  ElementsCatalogSchema,
  getCatalogElement,
} from '@/catalog/elements'
import raw from '@/catalog/elements.json'

describe('catalogue elements.json', () => {
  it('parse zod OK et contient cadres / caissons / écrans / logos', () => {
    const parsed = ElementsCatalogSchema.parse(raw)
    expect(parsed.items.length).toBeGreaterThan(10)
    expect(getCatalogElement('frame-80x120')).toBeTruthy()
    expect(getCatalogElement('frame-230x150')?.width).toBe(230)
    expect(getCatalogElement('lightbox-80x120')?.emissive).toBe(true)
    expect(getCatalogElement('screen-42')?.acceptsVideo).toBe(true)
    expect(getCatalogElement('logo-50x50')).toBeTruthy()
    expect(getCatalogElement('shelf-100x30')?.acceptsVisual).toBe(false)
    expect(catalogElements.some((e) => e.forbiddenTag === 'rollup')).toBe(true)
  })
})
