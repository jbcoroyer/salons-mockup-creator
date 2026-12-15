import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  catalogFurniture,
  furnitureCatalog,
  getCatalogFurniture,
} from './furniture'

describe('catalogue mobilier BF', () => {
  it('parse le guide VIV Asia 2027', () => {
    expect(furnitureCatalog.source).toMatch(/VIV Asia 2027/i)
    expect(catalogFurniture.length).toBeGreaterThanOrEqual(10)
  })

  it('comptoir forfaitaire 100×50×100', () => {
    const c = getCatalogFurniture('counter-vitrine-led')
    expect(c).toBeDefined()
    expect(c!.width).toBe(100)
    expect(c!.depth).toBe(50)
    expect(c!.height).toBe(100)
    expect(c!.kit).toBe(true)
    expect(c!.cotesSource).toBe('guide-bf')
  })

  it('table ronde forfaitaire Ø80×H75', () => {
    const t = getCatalogFurniture('table-round-80')
    expect(t?.width).toBe(80)
    expect(t?.height).toBe(75)
    expect(t?.kit).toBe(true)
  })

  it('tous les items sont au sol', () => {
    for (const it of catalogFurniture) {
      expect(it.mount).toBe('floor')
      expect(it.height).toBeGreaterThan(0)
    }
  })

  it('chaque item BF a un GLB catalogue (pas un cube proxy)', () => {
    for (const it of catalogFurniture) {
      expect(it.model).toMatch(/\.glb$/)
      expect(it.model).toBe(`${it.id}.glb`)
      const file = path.resolve(
        process.cwd(),
        'public/models/furniture',
        it.model!,
      )
      expect(existsSync(file), `manque ${it.model}`).toBe(true)
    }
    const fauteuil = getCatalogFurniture('armchair-white')
    expect(fauteuil?.width).toBe(79)
    expect(fauteuil?.depth).toBe(71)
    expect(fauteuil?.height).toBe(76)
    const col = getCatalogFurniture('column-glass-storage')
    expect(col?.width).toBe(50)
    expect(col?.height).toBe(200)
  })
})
