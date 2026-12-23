import { describe, expect, it } from 'vitest'
import {
  furnitureSurfaceFromPbr,
  wallUsesWoodMaps,
} from './pbrTextures'

describe('wallUsesWoodMaps', () => {
  it('réserve le bois au matériau lightWood', () => {
    expect(wallUsesWoodMaps('lightWood')).toBe(true)
    expect(wallUsesWoodMaps('whiteMelamine')).toBe(false)
    expect(wallUsesWoodMaps('whiteMDF')).toBe(false)
    expect(wallUsesWoodMaps('rigidPanel')).toBe(false)
    expect(wallUsesWoodMaps(undefined)).toBe(false)
  })
})

describe('furnitureSurfaceFromPbr', () => {
  it('classe verre, chrome, tissu et stratifié', () => {
    expect(furnitureSurfaceFromPbr(0.05, 0.08, true)).toBe('glass')
    expect(furnitureSurfaceFromPbr(0.88, 0.22, false)).toBe('metal')
    expect(furnitureSurfaceFromPbr(0.02, 0.7, false)).toBe('fabric')
    expect(furnitureSurfaceFromPbr(0.04, 0.58, false)).toBe('laminate')
  })
})
