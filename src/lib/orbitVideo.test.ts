import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  buildPresentationKeyframes,
  clampOrbitDurationSec,
  clampOrbitFps,
  easeInOutCubic,
  extensionForRecorderMime,
  orbitCameraPosition,
  orbitLookTargetY,
  orderWallsForSweep,
  pickRecorderMimeType,
  presentationArcForCorner,
  presentationCameraSample,
  resolveOrbitVideoSize,
  wallFeatureAzimuth,
  ORBIT_VIDEO_MAX_LONG_EDGE,
} from '@/lib/orbitVideo'

describe('easeInOutCubic', () => {
  it('borne 0 et 1, accélère puis freine', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(1)).toBe(1)
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5)
    expect(easeInOutCubic(0.25)).toBeLessThan(0.25)
    expect(easeInOutCubic(0.75)).toBeGreaterThan(0.75)
  })
})

describe('presentationCameraSample', () => {
  const ctx = {
    widthCm: 600,
    depthCm: 400,
    openCorner: 'none' as const,
  }

  it('reste côté allée (hémisphère −Z) pour un U ouvert façade', () => {
    const samples = [0, 0.25, 0.5, 0.75, 1].map((p) =>
      presentationCameraSample(p, ctx),
    )
    for (const s of samples) {
      // Pas derrière le stand (z caméra nettement positif = dos)
      expect(s.position[2]).toBeLessThan(120)
      expect(s.position[1]).toBeGreaterThan(150)
    }
  })

  it('change de point de vue entre début, milieu et fin', () => {
    const a = presentationCameraSample(0, ctx)
    const mid = presentationCameraSample(0.5, ctx)
    const end = presentationCameraSample(1, ctx)
    expect(
      Math.hypot(a.position[0] - mid.position[0], a.position[2] - mid.position[2]),
    ).toBeGreaterThan(80)
    expect(
      Math.hypot(mid.position[0] - end.position[0], mid.position[2] - end.position[2]),
    ).toBeGreaterThan(40)
  })

  it('s’éloigne si le stand est plus grand', () => {
    const small = presentationCameraSample(0.2, {
      widthCm: 300,
      depthCm: 300,
      openCorner: 'none',
    })
    const large = presentationCameraSample(0.2, {
      widthCm: 1200,
      depthCm: 1200,
      openCorner: 'none',
    })
    const rSmall = Math.hypot(small.position[0], small.position[2])
    const rLarge = Math.hypot(large.position[0], large.position[2])
    expect(rLarge).toBeGreaterThan(rSmall)
  })

  it('biais look-at vers le mur fond au milieu (U)', () => {
    const mid = presentationCameraSample(0.5, ctx)
    // Vers le fond (+Z) quand on présente le mur arrière
    expect(mid.lookAt[2]).toBeGreaterThanOrEqual(0)
  })

  it('L front-right évite le quadrant arrière-gauche inutile', () => {
    const samples = [0, 0.35, 0.7, 1].map((p) =>
      presentationCameraSample(p, {
        widthCm: 600,
        depthCm: 300,
        openCorner: 'front-right',
      }),
    )
    for (const s of samples) {
      // Pas profondément derrière (+Z large) ni trop à gauche extérieur
      expect(s.position[2]).toBeLessThan(200)
    }
  })
})

describe('buildPresentationKeyframes', () => {
  it('timeline 0→1 croissante avec au moins intro + murs + outro', () => {
    const keys = buildPresentationKeyframes('none', 600, 400)
    expect(keys.length).toBeGreaterThanOrEqual(5)
    expect(keys[0]!.t).toBe(0)
    expect(keys[keys.length - 1]!.t).toBe(1)
    for (let i = 1; i < keys.length; i++) {
      expect(keys[i]!.t).toBeGreaterThanOrEqual(keys[i - 1]!.t)
    }
  })

  it('arc front-right démarre côté allée', () => {
    const arc = presentationArcForCorner('front-right')
    expect(arc.startAz).toBeGreaterThan(Math.PI * 0.5)
    expect(arc.startAz).toBeLessThan(Math.PI * 1.5)
  })
})

describe('orderWallsForSweep / wallFeatureAzimuth', () => {
  it('ordonne left → back → right pour un balayage U', () => {
    const ordered = orderWallsForSweep(
      ['back', 'right', 'left'],
      Math.PI * 1.38,
      Math.PI * 0.62,
    )
    expect(ordered[0]).toBe('left')
    expect(ordered[ordered.length - 1]).toBe('right')
    expect(ordered).toContain('back')
  })

  it('azimuts distincts par mur', () => {
    expect(wallFeatureAzimuth('back')).toBeCloseTo(Math.PI, 5)
    expect(wallFeatureAzimuth('left')).not.toBeCloseTo(
      wallFeatureAzimuth('right'),
      1,
    )
  })
})

describe('orbitCameraPosition (compat)', () => {
  it('délègue à la présentation façade ouverte', () => {
    const a = orbitCameraPosition(0.3, 600, 400)
    const b = presentationCameraSample(0.3, {
      widthCm: 600,
      depthCm: 400,
      openCorner: 'none',
    }).position
    expect(a[0]).toBeCloseTo(b[0], 5)
    expect(a[1]).toBeCloseTo(b[1], 5)
    expect(a[2]).toBeCloseTo(b[2], 5)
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
