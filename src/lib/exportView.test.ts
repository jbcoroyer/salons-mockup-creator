import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  captureView,
  captureViewPng,
  downloadDataUrl,
  exportView,
  exportViewPng,
  resolveExportSize,
  EXPORT_MAX_LONG_EDGE,
} from '@/lib/exportView'
import { sceneBridge } from '@/scene/CameraBridge'

describe('resolveExportSize', () => {
  it('conserve le ratio paysage pour 2K', () => {
    const size = resolveExportSize(1600, 900, '2k')
    expect(size.width).toBe(2560)
    expect(size.height).toBe(1440)
  })

  it('conserve le ratio portrait pour 1080p', () => {
    const size = resolveExportSize(900, 1600, '1080p')
    expect(size.height).toBe(1920)
    expect(size.width).toBe(1080)
  })

  it('4K reste sous le plafond app', () => {
    const size = resolveExportSize(1920, 1080, '4k')
    expect(size.width).toBe(3840)
    expect(size.height).toBe(2160)
    expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(
      EXPORT_MAX_LONG_EDGE,
    )
  })

  it('viewport reprend le grand côté actuel', () => {
    const size = resolveExportSize(1280, 720, 'viewport')
    expect(size.width).toBe(1280)
    expect(size.height).toBe(720)
  })

  it('custom plafonne à EXPORT_MAX_LONG_EDGE', () => {
    const size = resolveExportSize(1920, 1080, 'custom', 99999)
    expect(size.width).toBe(EXPORT_MAX_LONG_EDGE)
    expect(size.height).toBe(Math.round(EXPORT_MAX_LONG_EDGE / (1920 / 1080)))
  })
})

describe('exportView capture', () => {
  beforeEach(() => {
    sceneBridge.canvas = null
    sceneBridge.gl = null
    sceneBridge.scene = null
    sceneBridge.camera = null
  })

  afterEach(() => {
    sceneBridge.canvas = null
    sceneBridge.gl = null
    sceneBridge.scene = null
    sceneBridge.camera = null
    vi.restoreAllMocks()
  })

  it('retourne null sans canvas', () => {
    expect(captureViewPng()).toBeNull()
    expect(captureView()).toBeNull()
    expect(exportViewPng()).toBe(false)
    expect(exportView()).toBe(false)
  })

  it('capture PNG via toDataURL après resize WebGL', () => {
    const toDataURL = vi.fn(() => 'data:image/png;base64,abc')
    const setSize = vi.fn()
    const setPixelRatio = vi.fn()
    const getSize = vi.fn((v: { set: (x: number, y: number) => void }) => {
      v.set(800, 450)
      return v
    })
    const render = vi.fn()
    const updateProjectionMatrix = vi.fn()

    sceneBridge.canvas = {
      toDataURL,
      clientWidth: 800,
      clientHeight: 450,
      width: 800,
      height: 450,
    } as unknown as HTMLCanvasElement
    sceneBridge.gl = {
      getSize,
      getPixelRatio: () => 1.5,
      setSize,
      setPixelRatio,
      render,
      domElement: sceneBridge.canvas,
    } as unknown as typeof sceneBridge.gl
    sceneBridge.scene = {} as typeof sceneBridge.scene
    sceneBridge.camera = {
      isPerspectiveCamera: true,
      aspect: 800 / 450,
      updateProjectionMatrix,
    } as unknown as typeof sceneBridge.camera

    const result = captureView({ resolution: '2k', format: 'png' })
    expect(result).not.toBeNull()
    expect(result?.width).toBe(2560)
    expect(result?.height).toBe(1440)
    expect(result?.extension).toBe('png')
    expect(toDataURL).toHaveBeenCalledWith('image/png')
    expect(setSize).toHaveBeenCalledWith(2560, 1440, false)
    // Restauration taille d’écran
    expect(setSize).toHaveBeenCalledWith(800, 450, false)
    expect(setPixelRatio).toHaveBeenCalledWith(1)
    expect(setPixelRatio).toHaveBeenCalledWith(1.5)
  })

  it('capture JPEG avec qualité', () => {
    const toDataURL = vi.fn(() => 'data:image/jpeg;base64,xyz')
    const setSize = vi.fn()
    const setPixelRatio = vi.fn()
    const getSize = vi.fn((v: { set: (x: number, y: number) => void }) => {
      v.set(1000, 1000)
      return v
    })
    const render = vi.fn()

    sceneBridge.canvas = {
      toDataURL,
      clientWidth: 1000,
      clientHeight: 1000,
      width: 1000,
      height: 1000,
    } as unknown as HTMLCanvasElement
    sceneBridge.gl = {
      getSize,
      getPixelRatio: () => 1,
      setSize,
      setPixelRatio,
      render,
      domElement: sceneBridge.canvas,
    } as unknown as typeof sceneBridge.gl
    sceneBridge.scene = {} as typeof sceneBridge.scene
    sceneBridge.camera = {
      isPerspectiveCamera: false,
    } as unknown as typeof sceneBridge.camera

    const result = captureView({
      resolution: '1080p',
      format: 'jpeg',
      jpegQuality: 0.85,
    })
    expect(result?.mime).toBe('image/jpeg')
    expect(result?.extension).toBe('jpg')
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.85)
  })

  it('télécharge .png et .jpg selon l’extension', () => {
    const click = vi.fn()
    const anchor = { click, href: '', download: '' }
    const createElement = vi.fn(() => anchor)
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { createElement },
    })
    downloadDataUrl('data:image/png;base64,x', 'Mon Stand')
    expect(anchor.download).toBe('Mon Stand.png')
    downloadDataUrl('data:image/jpeg;base64,x', 'Mon Stand.jpg')
    expect(anchor.download).toBe('Mon Stand.jpg')
  })
})
