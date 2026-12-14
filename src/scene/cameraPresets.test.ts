import { describe, expect, it } from 'vitest'
import {
  ISO_ELEVATION_RAD,
  isoCameraPosition,
  isoOrthoZoom,
} from './cameraPresets'

describe('cameraPresets iso', () => {
  it('élévation ≈ 35,264°', () => {
    expect(ISO_ELEVATION_RAD * (180 / Math.PI)).toBeCloseTo(35.264, 2)
  })

  it('front-right : +X −Z, Y > 0', () => {
    const [x, y, z] = isoCameraPosition('front-right', 600, 300)
    expect(x).toBeGreaterThan(0)
    expect(y).toBeGreaterThan(0)
    expect(z).toBeLessThan(0)
  })

  it('back-left : −X +Z', () => {
    const [x, , z] = isoCameraPosition('back-left', 600, 300)
    expect(x).toBeLessThan(0)
    expect(z).toBeGreaterThan(0)
  })

  it('zoom ortho borné', () => {
    expect(isoOrthoZoom(600, 300)).toBeGreaterThan(0.2)
    expect(isoOrthoZoom(600, 300)).toBeLessThan(2.5)
    expect(isoOrthoZoom(100, 100)).toBeGreaterThan(isoOrthoZoom(900, 900))
  })
})
