import { describe, expect, it } from 'vitest'
import { MeshStandardMaterial } from 'three'
import { dressFurnitureMaterial } from './furniturePbr'
import type { PbrMaps } from './pbrTextures'
import { Texture, Vector2 } from 'three'

function dummyMaps(): PbrMaps {
  return {
    map: new Texture(),
    roughnessMap: new Texture(),
    normalMap: new Texture(),
    normalScale: new Vector2(0.2, 0.2),
  }
}

describe('dressFurnitureMaterial', () => {
  it('convertit le verre sans planter', () => {
    const src = new MeshStandardMaterial({
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
    })
    const maps = {
      laminate: dummyMaps(),
      fabric: dummyMaps(),
      metal: dummyMaps(),
    }
    const out = dressFurnitureMaterial(src, maps)
    expect(out.type).toBe('MeshPhysicalMaterial')
    expect(out.transparent).toBe(true)
  })
})
