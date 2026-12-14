import { describe, expect, it } from 'vitest'
import { getCatalogFurniture } from '@/catalog/furniture'
import {
  clampFurnitureToStand,
  createPlacedFurniture,
  softCollisionWarning,
  snapFurniturePose,
} from './furniturePlacement'

describe('furniturePlacement', () => {
  it('snap 5 cm + rotation 90°', () => {
    const p = snapFurniturePose(12.3, -7.8, 95)
    expect(p.x).toBe(10)
    expect(p.z).toBe(-10)
    expect(p.rotationY).toBe(90)
  })

  it('clamp dans le stand 600×300', () => {
    const cat = getCatalogFurniture('counter-vitrine-led')!
    const c = clampFurnitureToStand(500, 200, 600, 300, cat)
    expect(c.x).toBeLessThanOrEqual(300 - 50)
    expect(c.z).toBeLessThanOrEqual(150 - 25)
  })

  it('collision soft', () => {
    const cat = getCatalogFurniture('table-round-80')!
    const a = createPlacedFurniture(cat, 0, 0)
    const warn = softCollisionWarning(
      10,
      0,
      cat,
      [a],
      (id) => getCatalogFurniture(id),
    )
    expect(warn).toMatch(/Chevauchement/)
  })

  it('sérialise un PlacedFurniture', () => {
    const cat = getCatalogFurniture('chair-white')!
    const item = createPlacedFurniture(cat, 25, -15, 180)
    expect(item.catalogId).toBe('chair-white')
    expect(item.x % 5).toBe(0)
    expect(item.rotationY).toBe(180)
  })
})
