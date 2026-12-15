import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  canCaptureSceneThumbnail,
  drawStandThumbnail,
} from '@/lib/projectThumbnail'
import { createStudioStand } from '@/lib/standGeometry'
import { vivAsia2027 } from '@/presets'
import { sceneBridge } from '@/scene/CameraBridge'

describe('projectThumbnail', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    sceneBridge.canvas = null
    sceneBridge.gl = null
    sceneBridge.scene = null
    sceneBridge.camera = null
  })

  it('canCaptureSceneThumbnail false sans bridge', () => {
    expect(canCaptureSceneThumbnail()).toBe(false)
  })

  it('canCaptureSceneThumbnail true si bridge complet', () => {
    sceneBridge.canvas = {} as HTMLCanvasElement
    sceneBridge.gl = {} as never
    sceneBridge.scene = {} as never
    sceneBridge.camera = {} as never
    expect(canCaptureSceneThumbnail()).toBe(true)
  })

  it('drawStandThumbnail utilise les cotes stand (tests legacy)', () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 600,
      depthCm: 300,
    })
    const ops: string[] = []
    const g = { addColorStop: () => undefined }
    const ctx = {
      createLinearGradient: () => g,
      createRadialGradient: () => g,
      fillRect: () => {
        ops.push('fillRect')
      },
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      closePath: () => undefined,
      fill: () => {
        ops.push('fill')
      },
      stroke: () => undefined,
      ellipse: () => undefined,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D

    drawStandThumbnail(ctx, stand, 320, 200)
    expect(ops).toContain('fillRect')
    expect(stand.widthAxis).toBe(600)
  })
})
