import { describe, expect, it } from 'vitest'
import type { PrintZone, Wall } from '@/presets'
import {
  createFullWallZone,
  createRectZone,
  printableArea,
  remapPrintZones,
  wallLength,
} from '@/lib/printZones'
import { vivAsia2027, vivEurope2026, vivMea2025 } from '@/presets'

function wallStub(partial: Partial<Wall> & Pick<Wall, 'start' | 'end'>): Wall {
  return {
    id: 'wall-back',
    kind: 'back',
    side: 'back',
    height: 250,
    thickness: 8,
    material: 'rigidPanel',
    printZones: [],
    ...partial,
  }
}

describe('bug1: zones taille fixe au remap', () => {
  it('conserve largeur×hauteur d’un panneau 230×150', () => {
    const panel: PrintZone = {
      id: 'z1',
      face: 'front',
      x: 20,
      y: 40,
      width: 230,
      height: 150,
      label: 'Panneau',
      fit: 'cover',
      offset: [0, 0],
      scale: 1,
      kind: 'panel',
    }
    const next = remapPrintZones([panel], 400, 250, 600, 290)
    expect(next[0]!.width).toBe(230)
    expect(next[0]!.height).toBe(150)
    expect(next[0]!.x + next[0]!.width).toBeLessThanOrEqual(600 + 0.01)
    expect(next[0]!.y + next[0]!.height).toBeLessThanOrEqual(290 + 0.01)
  })

  it('reremplit un mur entier (kind full)', () => {
    const full: PrintZone = {
      id: 'zf',
      face: 'front',
      x: 0,
      y: 0,
      width: 400,
      height: 250,
      label: 'Mur entier',
      fit: 'cover',
      offset: [0, 0],
      scale: 1,
      kind: 'full',
    }
    const next = remapPrintZones([full], 400, 250, 600, 290)
    expect(next[0]!.kind).toBe('full')
    expect(next[0]!.width).toBe(600)
    expect(next[0]!.height).toBe(290)
  })
})

describe('bug3+4: printableArea + mur entier = face visible', () => {
  it('applique plinthe + maxPrintHeight (MEA)', () => {
    const wall = wallStub({
      start: [0, 0],
      end: [400, 0],
      height: 290,
      thickness: 16,
    })
    const area = printableArea(wall, vivMea2025, {
      adjoiningThickness: 16,
    })
    expect(area.y).toBe(45) // plinthe
    expect(area.height).toBeLessThanOrEqual(215) // maxPrintHeight
    expect(area.width).toBeLessThan(400) // coin caché retiré
  })

  it('createFullWallZone respecte printableArea', () => {
    const wall = wallStub({
      start: [-200, 196],
      end: [200, 196],
      height: 250,
      thickness: 8,
    })
    const zone = createFullWallZone(wall, vivAsia2027, {
      adjoiningThickness: 8,
    })
    expect(zone.kind).toBe('full')
    expect(zone.width).toBeLessThan(wallLength(wall))
    expect(zone.x).toBeGreaterThanOrEqual(0)
  })

  it('createFullWallZone accepte fit contain (PDF)', () => {
    const wall = wallStub({ start: [0, 0], end: [400, 0], height: 250 })
    const zone = createFullWallZone(wall, vivAsia2027, { fit: 'contain' })
    expect(zone.fit).toBe('contain')
    expect(zone.kind).toBe('full')
  })
})

describe('createRectZone kind panel', () => {
  it('marque kind=panel', () => {
    const wall = wallStub({ start: [0, 0], end: [400, 0] })
    const z = createRectZone(wall, { width: 100, height: 150 })
    expect(z.kind).toBe('panel')
    expect(z.width).toBe(100)
    expect(z.height).toBe(150)
  })
})

describe('presets maxPrintHeight', () => {
  it('Europe / Asia / MEA exposent maxPrintHeight', () => {
    expect(vivEurope2026.maxPrintHeight).toBe(240)
    expect(vivAsia2027.maxPrintHeight).toBe(250)
    expect(vivMea2025.maxPrintHeight).toBe(215)
  })
})
