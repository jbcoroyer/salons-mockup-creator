import { sceneBridge } from '@/scene/CameraBridge'
import { safeFilename } from '@/lib/projectFile'

export type ExportPngOptions = {
  filename?: string
}

/**
 * Capture la vue 3D courante en PNG.
 * Requiert `preserveDrawingBuffer: true` sur le Canvas R3F.
 */
export function captureViewPng(): string | null {
  const { canvas, gl, scene, camera } = sceneBridge
  if (!canvas) return null

  if (gl && scene && camera) {
    try {
      gl.render(scene, camera)
    } catch (err) {
      console.warn('[exportView] render flush failed', err)
    }
  }

  try {
    return canvas.toDataURL('image/png')
  } catch (err) {
    console.warn('[exportView] toDataURL failed', err)
    return null
  }
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename.endsWith('.png') ? filename : `${filename}.png`
  a.click()
}

export function exportViewPng(options?: ExportPngOptions): boolean {
  const dataUrl = captureViewPng()
  if (!dataUrl) return false
  const name = options?.filename ?? 'stand-vue'
  downloadDataUrl(dataUrl, `${safeFilename(name)}.png`)
  return true
}
