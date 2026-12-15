import { describe, expect, it } from 'vitest'
import { getCatalogLight } from '@/catalog/lights'
import { kelvinToHex, kelvinToRgb } from '@/lib/kelvin'
import {
  clampLightToStand,
  createPlacedLight,
  lightRenderIntensity,
  lightRenderPower,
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

  it('power (lm) croît et 100% >> 0%', () => {
    const zero = lightRenderPower('spot', 0)
    const full = lightRenderPower('spot', 100)
    expect(full).toBeGreaterThan(zero * 5)
    expect(full).toBeGreaterThan(20000)
  })
})

describe('kelvin', () => {
  it('chaud plus rouge que froid — écart 2700/6500 évident', () => {
    const [rWarm, gWarm, bWarm] = kelvinToRgb(2700)
    const [rCool, gCool, bCool] = kelvinToRgb(6500)
    expect(rWarm).toBeGreaterThan(0.9)
    expect(bWarm).toBeLessThan(0.35)
    expect(bCool).toBeGreaterThan(0.9)
    expect(rCool).toBeLessThan(0.85)
    // Canal rouge : chaud >> froid ; bleu : froid >> chaud
    expect(rWarm - rCool).toBeGreaterThan(0.2)
    expect(bCool - bWarm).toBeGreaterThan(0.5)
    expect(gWarm).toBeLessThan(gCool + 0.05)
  })

  it('hex valide', () => {
    expect(kelvinToHex(4000)).toMatch(/^#[0-9a-f]{6}$/)
    expect(kelvinToHex(2700)).not.toBe(kelvinToHex(6500))
  })
})
