import { describe, expect, it } from 'vitest'
import {
  measureFasciaTextWidth,
  nameLedPlateWidth,
} from '@/scene/Superstructure'

describe('dalle LED — largeur dynamique', () => {
  it('nameLedPlateWidth grandit avec le texte et respecte min/max', () => {
    expect(nameLedPlateWidth(40, 400)).toBe(80) // min 80
    expect(nameLedPlateWidth(100, 400)).toBe(124) // 100 + 2*12
    expect(nameLedPlateWidth(500, 200)).toBe(200) // cap max
  })

  it('noms longs mesurent plus large que courts (heuristique/canvas)', () => {
    const short = measureFasciaTextWidth('IDENA', 14, 0.04)
    const long = measureFasciaTextWidth('STI BIOTECHNOLOGIE', 14, 0.04)
    expect(long).toBeGreaterThan(short)
    const plateShort = nameLedPlateWidth(short, 500)
    const plateLong = nameLedPlateWidth(long, 500)
    expect(plateLong).toBeGreaterThan(plateShort)
    expect(plateLong).toBeGreaterThan(120) // dépasse l’ancienne largeur fixe
  })
})
