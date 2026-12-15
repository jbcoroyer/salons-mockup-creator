import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { captureViewPng, downloadDataUrl, exportViewPng } from '@/lib/exportView'
import { sceneBridge } from '@/scene/CameraBridge'

describe('exportView PNG', () => {
  beforeEach(() => {
    sceneBridge.canvas = null
    sceneBridge.gl = null
    sceneBridge.scene = null
    sceneBridge.camera = null
  })

  afterEach(() => {
    sceneBridge.canvas = null
    vi.restoreAllMocks()
  })

  it('retourne null sans canvas', () => {
    expect(captureViewPng()).toBeNull()
    expect(exportViewPng()).toBe(false)
  })

  it('capture toDataURL image/png', () => {
    const toDataURL = vi.fn(() => 'data:image/png;base64,abc')
    sceneBridge.canvas = { toDataURL } as unknown as HTMLCanvasElement
    expect(captureViewPng()).toBe('data:image/png;base64,abc')
    expect(toDataURL).toHaveBeenCalledWith('image/png')
  })

  it('télécharge un fichier .png', () => {
    const click = vi.fn()
    const anchor = { click, href: '', download: '' }
    const createElement = vi.fn(() => anchor)
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { createElement },
    })
    downloadDataUrl('data:image/png;base64,x', 'Mon Stand')
    expect(createElement).toHaveBeenCalledWith('a')
    expect(click).toHaveBeenCalled()
    expect(anchor.download).toBe('Mon Stand.png')
  })
})
