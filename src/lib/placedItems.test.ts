import { describe, expect, it } from 'vitest'
import { getCatalogElement } from '@/catalog/elements'
import {
  alertsForItem,
  clampItemToPrintable,
  createPlacedItem,
  resolvePlacedElement,
  snapCoord,
  snapItemOnWall,
  SNAP_EYE_AXIS_CM,
  SNAP_GRID_CM,
} from '@/lib/placedItems'
import { vivAsia2027, type Wall } from '@/presets'
import { StandSchema } from '@/presets/types'
import { createStudioStand } from '@/lib/standGeometry'

function wallStub(partial: Partial<Wall> = {}): Wall {
  return {
    id: 'wall-back',
    kind: 'back',
    side: 'back',
    start: [-300, 146],
    end: [300, 146],
    height: 250,
    thickness: 8,
    material: 'rigidPanel',
    printZones: [],
    ...partial,
  }
}

describe('aimantation éléments', () => {
  it('snapCoord grille 5 cm', () => {
    expect(snapCoord(12)).toBe(10)
    expect(snapCoord(13)).toBe(15)
  })

  it('snapCoord privilégie un guide proche (axe 160)', () => {
    const centerY = SNAP_EYE_AXIS_CM - 60 // centre item h=120 → y = 100
    // Valeur proche de l’axe → aimante
    expect(snapCoord(101, [centerY], SNAP_GRID_CM, 2.5)).toBe(centerY)
  })

  it('snapItemOnWall centre vers guides mur', () => {
    const wall = wallStub()
    const cat = getCatalogElement('frame-80x120')!
    const sn = snapItemOnWall(wall, cat, 261, 98, [], vivAsia2027)
    // x proche centre mur (600/2 - 40 = 260)
    expect(Math.abs(sn.x - 260)).toBeLessThanOrEqual(5)
  })
})

describe('contraintes bande imprimable', () => {
  it('clampItemToPrintable ramène hors bande', () => {
    const wall = wallStub()
    const cat = getCatalogElement('frame-80x120')!
    const out = clampItemToPrintable(wall, cat, -50, 400, vivAsia2027)
    expect(out.clamped).toBe(true)
    expect(out.x).toBeGreaterThanOrEqual(0)
    expect(out.y + cat.height).toBeLessThanOrEqual(wall.height + 0.01)
  })

  it('alerte forbidden + heavy', () => {
    const wall = wallStub()
    const rollup = getCatalogElement('rollup')!
    const item = createPlacedItem(rollup, wall.id, 10, 10)
    const alerts = alertsForItem(item, wall, rollup, vivAsia2027)
    expect(alerts.some((a) => a.code === 'forbidden')).toBe(true)

    const screen = getCatalogElement('screen-50')!
    const heavy = createPlacedItem(screen, wall.id, 10, 40)
    const heavyAlerts = alertsForItem(heavy, wall, screen, vivAsia2027)
    expect(heavyAlerts.some((a) => a.code === 'heavy')).toBe(true)
  })
})

describe('sérialisation projet avec objets', () => {
  it('StandSchema conserve placedItems', () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 600,
      depthCm: 300,
    })
    const cat = getCatalogElement('logo-50x50')!
    const wall = stand.walls.find((w) => w.side === 'back')!
    const item = createPlacedItem(cat, wall.id, 20, 160)
    stand.placedItems = [item]
    const parsed = StandSchema.parse(structuredClone(stand))
    expect(parsed.placedItems).toHaveLength(1)
    expect(parsed.placedItems[0].catalogId).toBe('logo-50x50')
    expect(parsed.placedItems[0].attachedToWallId).toBe(wall.id)
    expect(parsed.placedItems[0].width).toBe(cat.width)
    expect(parsed.placedItems[0].height).toBe(cat.height)
  })

  it('resolvePlacedElement applique les overrides taille/finition', () => {
    const cat = getCatalogElement('frame-80x120')!
    const item = createPlacedItem(cat, 'wall-1', 10, 40)
    item.width = 100
    item.height = 150
    item.finish = 'wood'
    const resolved = resolvePlacedElement(item)!
    expect(resolved.width).toBe(100)
    expect(resolved.height).toBe(150)
    expect(resolved.finish).toBe('wood')
    expect(resolved.depth).toBe(cat.depth)
    expect(resolved.kind).toBe('frame')
  })
})
