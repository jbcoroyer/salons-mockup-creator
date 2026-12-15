import { describe, expect, it } from 'vitest'
import {
  catalogLights,
  getCatalogLight,
  kelvinLabel,
  lightsCatalog,
} from './lights'

describe('catalogue lumières', () => {
  it('parse le catalogue', () => {
    expect(lightsCatalog.source).toMatch(/éclairage/i)
    expect(catalogLights.length).toBeGreaterThanOrEqual(6)
  })

  it('bande LED 100 cm', () => {
    const led = getCatalogLight('led-strip-100')
    expect(led).toBeDefined()
    expect(led!.kind).toBe('led')
    expect(led!.width).toBe(100)
    expect(led!.defaultKelvin).toBe(4000)
    expect(led!.defaultIntensity).toBe(70)
  })

  it('spot plafond avec faisceau', () => {
    const spot = getCatalogLight('spot-plafond')
    expect(spot?.kind).toBe('spot')
    expect(spot?.defaultBeamDeg).toBeLessThanOrEqual(45)
    expect(spot?.defaultY).toBeGreaterThan(200)
  })

  it('tous les items ont intensité et Kelvin valides', () => {
    for (const it of catalogLights) {
      expect(it.defaultIntensity).toBeGreaterThanOrEqual(0)
      expect(it.defaultIntensity).toBeLessThanOrEqual(100)
      expect(it.defaultKelvin).toBeGreaterThanOrEqual(2000)
      expect(it.defaultKelvin).toBeLessThanOrEqual(8000)
      expect(it.defaultY).toBeGreaterThan(0)
    }
  })

  it('libellés chaleur FR', () => {
    expect(kelvinLabel(2700)).toBe('Très chaud')
    expect(kelvinLabel(4000)).toBe('Neutre')
    expect(kelvinLabel(6500)).toBe('Très froid')
  })
})
