import { describe, expect, it } from 'vitest'
import type { Wall } from '@/presets'
import { standShadowFixtureKeys } from './StandLighting'

function wall(id: string, length: number): Wall {
  return {
    id,
    kind: 'back',
    start: [0, 0],
    end: [length, 0],
    height: 250,
    thickness: 8,
    material: 'lightWood',
    printZones: [],
  }
}

describe('standShadowFixtureKeys', () => {
  it('limite à 2 canettes ombrées', () => {
    const keys = standShadowFixtureKeys([
      wall('a', 400),
      wall('b', 400),
      wall('c', 400),
    ])
    expect(keys.size).toBe(2)
  })
})
