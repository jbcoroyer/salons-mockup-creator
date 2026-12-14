import { describe, expect, it } from 'vitest'
import {
  HUMAN_NATIVE_HEIGHT,
  SCALE_HUMAN_HEIGHT_CM,
} from './ScaleHuman'

describe('ScaleHuman', () => {
  it('hauteur DA ~170–180 cm', () => {
    expect(SCALE_HUMAN_HEIGHT_CM).toBeGreaterThanOrEqual(170)
    expect(SCALE_HUMAN_HEIGHT_CM).toBeLessThanOrEqual(180)
  })

  it('scale GLB → cm cible', () => {
    const scale = SCALE_HUMAN_HEIGHT_CM / HUMAN_NATIVE_HEIGHT
    expect(HUMAN_NATIVE_HEIGHT * scale).toBeCloseTo(SCALE_HUMAN_HEIGHT_CM, 5)
    expect(scale).toBeCloseTo(70, 5)
  })
})
