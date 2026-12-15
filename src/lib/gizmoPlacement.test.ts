import { describe, expect, it } from 'vitest'
import {
  furnitureStoreFromWorld,
  wallItemFaceX,
  wallItemLocalFromStore,
  wallItemStoreFromLocal,
} from './gizmoPlacement'

describe('gizmoPlacement', () => {
  it('aller-retour mur local ↔ store', () => {
    const wallHeight = 250
    const wallLen = 600
    const catalogWidth = 80
    const catalogHeight = 120
    const faceX = wallItemFaceX(1, 5, 4)
    const local = wallItemLocalFromStore(
      100,
      80,
      wallHeight,
      wallLen,
      catalogWidth,
      catalogHeight,
      faceX,
    )
    expect(local.x).toBeCloseTo(faceX)
    const back = wallItemStoreFromLocal(
      local.y,
      local.z,
      wallHeight,
      wallLen,
      catalogWidth,
      catalogHeight,
    )
    expect(back.x).toBeCloseTo(100)
    expect(back.y).toBeCloseTo(80)
  })

  it('faceX suit le signe allée', () => {
    expect(wallItemFaceX(1, 10, 4, 0.4)).toBeCloseTo(5 + 2 + 0.4)
    expect(wallItemFaceX(-1, 10, 4, 0.4)).toBeCloseTo(-(5 + 2 + 0.4))
  })

  it('mobilier : X/Z monde, Y ignoré', () => {
    expect(furnitureStoreFromWorld(120.4, -35.2)).toEqual({
      x: 120.4,
      z: -35.2,
    })
  })
})
