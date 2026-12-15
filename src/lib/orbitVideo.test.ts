import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  clampOrbitDurationSec,
  clampOrbitFps,
  extensionForRecorderMime,
  orbitCameraPosition,
  orbitLookTargetY,
  pickRecorderMimeType,
  resolveOrbitVideoSize,
  ORBIT_VIDEO_MAX_LONG_EDGE,
} from '@/lib/orbitVideo'

describe('orbitCameraPosition', () => {
  it('fait un tour complet (progress 0 et 1 proches)', () => {
    const a = orbitCameraPosition(0, 600, 400)
    const b = orbitCameraPosition(1, 600, 400)
    expect(a[0]).toBeCloseTo(b[0], 5)
    expect(a[1]).toBeCloseTo(b[1], 5)
    expect(a[2]).toBeCloseTo(b[2], 5)
  })

  it('change d’azimut à mi-parcours', () => {
    const a = orbitCameraPosition(0, 600, 400)
    const mid = orbitCameraPosition(0.5, 600, 400)
    expect(Math.hypot(a[0] - mid[0], a[2] - mid[2])).toBeGreaterThan(100)
    expect(mid[1]).toBeGreaterThan(150)
  })

  it('s’éloigne si le stand est plus grand', () => {
    const small = orbitCameraPosition(0.1, 300, 300)
    const large = orbitCameraPosition(0.1, 1200, 1200)
    const rSmall = Math.hypot(small[0], small[2])
    const rLarge = Math.hypot(large[0], large[2])
    expect(rLarge).toBeGreaterThan(rSmall)
  })
})

describe('orbitLookTargetY', () => {
  it('reste borné entre 90 et hauteur d’œil', () => {
    expect(orbitLookTargetY([])).toBe(90)
    expect(orbitLookTargetY([250])).toBeGreaterThanOrEqual(90)
    expect(orbitLookTargetY([250])).toBeLessThanOrEqual(165)
    expect(orbitLookTargetY([800])).toBe(165)
  })
})

describe('resolveOrbitVideoSize', () => {
  it('conserve le ratio paysage à 1280', () => {
    const size = resolveOrbitVideoSize(1600, 900, 1280)
    expect(size.width).toBe(1280)
    expect(size.height).toBe(720)
  })

  it('plafonne au max vidéo', () => {
    const size = resolveOrbitVideoSize(1920, 1080, 99999)
    expect(size.width).toBe(ORBIT_VIDEO_MAX_LONG_EDGE)
  })

  it('null = taille canevas', () => {
    expect(resolveOrbitVideoSize(800, 450, null)).toEqual({
      width: 800,
      height: 450,
    })
  })
})

describe('clamp helpers', () => {
  it('borne durée et fps', () => {
    expect(clampOrbitDurationSec(1)).toBe(3)
    expect(clampOrbitDurationSec(40)).toBe(12)
    expect(clampOrbitDurationSec(Number.NaN)).toBe(6)
    expect(clampOrbitFps(5)).toBe(15)
    expect(clampOrbitFps(120)).toBe(60)
  })
})

describe('recorder mime', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('extension mp4 / webm', () => {
    expect(extensionForRecorderMime('video/webm;codecs=vp9')).toBe('webm')
    expect(extensionForRecorderMime('video/mp4')).toBe('mp4')
  })

  it('pickRecorderMimeType sans MediaRecorder', () => {
    vi.stubGlobal('MediaRecorder', undefined)
    expect(pickRecorderMimeType()).toBeNull()
  })

  it('pickRecorderMimeType avec support VP9', () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: (m: string) => m.includes('vp9'),
    })
    expect(pickRecorderMimeType()).toBe('video/webm;codecs=vp9')
  })
})

describe('canRecord / download smoke', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('extension et clamps restent stables', () => {
    expect(clampOrbitDurationSec(6)).toBe(6)
    expect(extensionForRecorderMime('video/webm')).toBe('webm')
  })
})
