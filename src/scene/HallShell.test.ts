import { describe, expect, it } from 'vitest'
import {
  WAREHOUSE_CM_SCALE,
  WAREHOUSE_NATIVE,
  WAREHOUSE_ROOF_CLIP_NATIVE_Y,
  warehouseRoofClipYCm,
} from './HallShell'

describe('HallShell warehouse scale', () => {
  it('agrandit le hall (scale > 100) pour scène BF', () => {
    expect(WAREHOUSE_CM_SCALE).toBeGreaterThan(100)
    const [w, h, d] = WAREHOUSE_NATIVE.size
    expect(w * WAREHOUSE_CM_SCALE).toBeGreaterThan(2000)
    expect(h * WAREHOUSE_CM_SCALE).toBeGreaterThan(700)
    expect(d * WAREHOUSE_CM_SCALE).toBeGreaterThan(6000)
  })

  it('coupe le toit sous la caméra iso (lisibilité dézoom)', () => {
    expect(WAREHOUSE_ROOF_CLIP_NATIVE_Y).toBeGreaterThan(2.5)
    expect(WAREHOUSE_ROOF_CLIP_NATIVE_Y).toBeLessThan(WAREHOUSE_NATIVE.size[1])
    const clipY = warehouseRoofClipYCm()
    // Au-dessus du stand (~250–300 cm), sous la caméra iso (~675 cm).
    expect(clipY).toBeGreaterThan(500)
    expect(clipY).toBeLessThan(650)
    expect(clipY).toBeLessThan(WAREHOUSE_NATIVE.size[1] * WAREHOUSE_CM_SCALE)
  })
})
