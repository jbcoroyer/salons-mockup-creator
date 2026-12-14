import { describe, expect, it } from 'vitest'
import { WAREHOUSE_CM_SCALE, WAREHOUSE_NATIVE } from './HallShell'

describe('HallShell warehouse scale', () => {
  it('agrandit le hall (scale > 100) pour scène BF', () => {
    expect(WAREHOUSE_CM_SCALE).toBeGreaterThan(100)
    const [w, h, d] = WAREHOUSE_NATIVE.size
    expect(w * WAREHOUSE_CM_SCALE).toBeGreaterThan(2000)
    expect(h * WAREHOUSE_CM_SCALE).toBeGreaterThan(700)
    expect(d * WAREHOUSE_CM_SCALE).toBeGreaterThan(6000)
  })
})
