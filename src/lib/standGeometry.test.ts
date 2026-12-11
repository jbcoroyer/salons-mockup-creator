import { describe, expect, it } from 'vitest'
import {
  createStudioStand,
  refitWallsToFootprint,
  wallLength,
} from '@/lib/standGeometry'
import { vivAsia2027, vivEurope2026, vivMea2025 } from '@/presets'

describe('bug2: hauteurs back vs side + plinthe', () => {
  it('Europe: fond 250, séparations 170', () => {
    const stand = createStudioStand({
      preset: vivEurope2026,
      widthCm: 600,
      depthCm: 300,
      openCorner: 'front-right',
    })
    const back = stand.walls.find((w) => w.side === 'back')!
    const side = stand.walls.find((w) => w.side === 'left' || w.side === 'right')!
    expect(back.height).toBe(250)
    expect(side.height).toBe(170)
  })

  it('MEA: fond 290, côtés 260', () => {
    const stand = createStudioStand({
      preset: vivMea2025,
      widthCm: 600,
      depthCm: 400,
      openCorner: 'front-right',
    })
    expect(stand.walls.find((w) => w.side === 'back')!.height).toBe(290)
    expect(
      stand.walls.find((w) => w.side === 'left' || w.side === 'right')!.height,
    ).toBe(260)
  })
})

describe('bug7: mur fond pleine largeur au refit', () => {
  it('élargit le fond quand le sol s’élargit (L)', () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 400,
      depthCm: 400,
      openCorner: 'front-right',
    })
    const before = wallLength(stand.walls.find((w) => w.side === 'back')!)
    expect(before).toBeCloseTo(400, 0)

    const next = refitWallsToFootprint(stand, 600, 400, 'front-right')
    const after = wallLength(next.walls.find((w) => w.side === 'back')!)
    expect(after).toBeCloseTo(600, 0)
  })

  it('côté respecte setback Asia (294 sur 400 → setback 98)', () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 400,
      depthCm: 400,
      openCorner: 'front-right',
    })
    const side = stand.walls.find((w) => w.side === 'left')!
    expect(wallLength(side)).toBeCloseTo(294, 0)
  })

  it('côté suit profondeur − setback au refit', () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 400,
      depthCm: 400,
      openCorner: 'front-right',
    })
    const next = refitWallsToFootprint(stand, 400, 500, 'front-right', vivAsia2027)
    const side = next.walls.find((w) => w.side === 'left')!
    // 500 − 98 = 402, borné par length preset 294 si length fixe…
    // Brief: setback — si length preset, min(length, depth); sinon depth-setback
    expect(wallLength(side)).toBeLessThanOrEqual(500)
    expect(wallLength(side)).toBeCloseTo(294, 0) // length preset Asia
  })
})

describe('Asia→MEA→Europe panneaux inchangés (intégration remap)', () => {
  it('panneaux 230×150 et 100×150 survivent au changement de salon via transfer', async () => {
    const { transferZonesBySide } = await import('@/lib/printZones')
    const asia = createStudioStand({
      preset: vivAsia2027,
      widthCm: 600,
      depthCm: 300,
      openCorner: 'front-right',
    })
    const back = asia.walls.find((w) => w.side === 'back')!
    back.printZones = [
      {
        id: 'p230',
        face: 'front',
        x: 40,
        y: 50,
        width: 230,
        height: 150,
        label: '230',
        fit: 'cover',
        offset: [0, 0],
        scale: 1,
        kind: 'panel',
      },
      {
        id: 'p100',
        face: 'front',
        x: 300,
        y: 50,
        width: 100,
        height: 150,
        label: '100',
        fit: 'cover',
        offset: [0, 0],
        scale: 1,
        kind: 'panel',
      },
    ]
    const mea = createStudioStand({
      preset: vivMea2025,
      widthCm: 600,
      depthCm: 300,
      openCorner: 'front-right',
    })
    const transferred = transferZonesBySide(mea.walls, asia.walls)
    const zones = transferred.find((w) => w.side === 'back')!.printZones
    expect(zones.find((z) => z.id === 'p230')).toMatchObject({
      width: 230,
      height: 150,
    })
    expect(zones.find((z) => z.id === 'p100')).toMatchObject({
      width: 100,
      height: 150,
    })
  })
})
