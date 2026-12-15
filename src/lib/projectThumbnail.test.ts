import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  THUMBNAIL_LONG_EDGE,
  drawStandThumbnail,
  renderStandThumbnailBlob,
} from '@/lib/projectThumbnail'
import { createStudioStand } from '@/lib/standGeometry'
import { vivAsia2027 } from '@/presets'

describe('projectThumbnail', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('dessine un stand sans inventer de cotes (utilise widthAxis/depthAxis)', () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 600,
      depthCm: 300,
    })
    const ops: string[] = []
    const ctx = {
      createLinearGradient: () => {
        ops.push('grad')
        return { addColorStop: () => undefined }
      },
      createRadialGradient: () => {
        ops.push('radial')
        return { addColorStop: () => undefined }
      },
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
      stroke: () => {
        ops.push('stroke')
      },
      ellipse: () => {
        ops.push('ellipse')
      },
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D

    drawStandThumbnail(ctx, stand, 320, 200)
    expect(ops).toContain('fillRect')
    expect(ops).toContain('fill')
    expect(stand.widthAxis).toBe(600)
    expect(stand.depthAxis).toBe(300)
  })

  it('exporte un blob JPEG via canvas', async () => {
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 400,
      depthCm: 400,
    })
    stand.furniture = [
      {
        id: 'f1',
        catalogId: 'chair-white',
        x: 0,
        z: 0,
        rotationY: 0,
        locked: false,
        hidden: false,
      },
    ]

    const fakeBlob = new Blob(['jpeg'], { type: 'image/jpeg' })
    const toBlob = vi.fn(
      (
        cb: BlobCallback,
        _type?: string,
        _quality?: number,
      ) => {
        cb(fakeBlob)
      },
    )
    const getContext = vi.fn(() => {
      const g = {
        addColorStop: () => undefined,
      }
      return {
        createLinearGradient: () => g,
        createRadialGradient: () => g,
        fillRect: () => undefined,
        beginPath: () => undefined,
        moveTo: () => undefined,
        lineTo: () => undefined,
        closePath: () => undefined,
        fill: () => undefined,
        stroke: () => undefined,
        ellipse: () => undefined,
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
      }
    })

    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') throw new Error(`unexpected ${tag}`)
        return {
          width: 0,
          height: 0,
          getContext,
          toBlob,
        }
      },
    })

    const blob = await renderStandThumbnailBlob(stand, {
      width: THUMBNAIL_LONG_EDGE,
      height: 280,
    })
    expect(blob.type).toBe('image/jpeg')
    expect(toBlob).toHaveBeenCalled()
    expect(getContext).toHaveBeenCalledWith('2d')
  })
})
