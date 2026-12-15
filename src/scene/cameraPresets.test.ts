import { describe, expect, it } from 'vitest'
import {
  CAMERA_PRESET_OPTIONS,
  ISO_ELEVATION_RAD,
  aisleCameraPosition,
  cornerCameraPosition,
  faceCameraPosition,
  isoCameraPosition,
  isoOrthoZoom,
  isOrthoPreset,
  normalizeCameraMode,
  topCameraPosition,
  topOrthoZoom,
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

describe('cameraPresets face / allée / dessus / 3/4', () => {
  it('normalise orbit → aisle', () => {
    expect(normalizeCameraMode('orbit')).toBe('aisle')
    expect(normalizeCameraMode(undefined)).toBe('aisle')
    expect(normalizeCameraMode('iso')).toBe('iso')
  })

  it('5 presets UI', () => {
    expect(CAMERA_PRESET_OPTIONS.map((o) => o.id)).toEqual([
      'aisle',
      'face',
      'corner',
      'iso',
      'top',
    ])
  })

  it('face : centré X≈0, hauteur œil', () => {
    const [x, y, z] = faceCameraPosition('front-right', 600, 300)
    expect(Math.abs(x)).toBeLessThan(1)
    expect(y).toBe(165)
    expect(z).toBeLessThan(0)
  })

  it('allée : offset latéral', () => {
    const [x, , z] = aisleCameraPosition('front-right', 600, 300)
    expect(x).toBeGreaterThan(0)
    expect(z).toBeLessThan(0)
  })

  it('3/4 : Y élevé', () => {
    const [, y] = cornerCameraPosition('front-right', 600, 300)
    expect(y).toBeGreaterThan(200)
  })

  it('dessus : quasi zenith', () => {
    const [x, y, z] = topCameraPosition(600, 300)
    expect(Math.abs(x)).toBeLessThan(1)
    expect(y).toBeGreaterThan(800)
    expect(Math.abs(z)).toBeLessThan(1)
    expect(topOrthoZoom(600, 300)).toBeGreaterThan(0.2)
  })

  it('iso et top sont ortho', () => {
    expect(isOrthoPreset('iso')).toBe(true)
    expect(isOrthoPreset('top')).toBe(true)
    expect(isOrthoPreset('face')).toBe(false)
    expect(isOrthoPreset('orbit')).toBe(false)
  })
})
