import { describe, expect, it } from 'vitest'
import { SCALE_HUMAN_HEIGHT_CM } from './ScaleHuman'

describe('ScaleHuman', () => {
  it('hauteur DA ~170–180 cm', () => {
    expect(SCALE_HUMAN_HEIGHT_CM).toBeGreaterThanOrEqual(170)
    expect(SCALE_HUMAN_HEIGHT_CM).toBeLessThanOrEqual(180)
  })
})
