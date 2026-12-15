import { describe, expect, it } from 'vitest'
import { getCatalogLight } from '@/catalog/lights'
import { kelvinToHex, kelvinToRgb } from '@/lib/kelvin'
import {
  clampLightToStand,
  createPlacedLight,
  lightRenderIntensity,
  snapLightPose,
} from '@/lib/lightPlacement'

describe('placement lumières', () => {
  it('snap 5 cm et rotation 15°', () => {
    const p = snapLightPose(12, 247, -8, 22)
    expect(p.x).toBe(10)
    expect(p.y).toBe(245)
    expect(p.z).toBe(-10)
    expect(p.rotationY).toBe(15)
  })

  it('clamp dans le stand', () => {
    const cat = getCatalogLight('spot-plafond')!
    const c = clampLightToStand(900, -900, 600, 300, cat)
    expect(c.x).toBeLessThanOrEqual(300)
    expect(c.z).toBeGreaterThanOrEqual(-150)
  })

  it('crée une lumière avec params catalogue', () => {
    const cat = getCatalogLight('led-strip-100')!
    const light = createPlacedLight(cat, 0, 0)
    expect(light.catalogId).toBe('led-strip-100')
    expect(light.intensity).toBe(70)
    expect(light.kelvin).toBe(4000)
    expect(light.y).toBe(250)
    expect(light.locked).toBe(false)
  })

  it('intensité rendu croît avec le %', () => {
    const low = lightRenderIntensity('spot', 20)
    const high = lightRenderIntensity('spot', 90)
    expect(high).toBeGreaterThan(low)
  })
})

describe('kelvin', () => {
  it('chaud plus rouge que froid', () => {
    const [rWarm] = kelvinToRgb(2700)
    const [rCool, , bCool] = kelvinToRgb(6500)
    expect(rWarm).toBeGreaterThan(0.9)
    expect(bCool).toBeGreaterThan(0.9)
    expect(rCool).toBeLessThanOrEqual(1)
  })

  it('hex valide', () => {
    expect(kelvinToHex(4000)).toMatch(/^#[0-9a-f]{6}$/)
  })
})
