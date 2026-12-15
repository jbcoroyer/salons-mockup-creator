import { Vector2 } from 'three'
import type { PerspectiveCamera } from 'three'
import { safeFilename } from '@/lib/projectFile'
import { sceneBridge } from '@/scene/CameraBridge'

/**
 * Plafond côté long — aligné sur MAX_DISPLAY_PX / SAFE_CANVAS_MAX_PX (4096)
 * déjà utilisés pour textures et canvas dans l’app.
 */
export const EXPORT_MAX_LONG_EDGE = 4096

/** Qualité JPEG par défaut (même ordre que l’import HD). */
export const DEFAULT_JPEG_QUALITY = 0.92

export type ExportImageFormat = 'png' | 'jpeg'

/**
 * Presets écran (pas des cotes métier stand).
 * Largeurs = côté long cible ; hauteur dérivée du ratio vue.
 */
export type ExportResolutionId =
  | 'viewport'
  | '1080p'
  | '2k'
  | '4k'
  | 'custom'

export type ExportResolutionPreset = {
  id: ExportResolutionId
  label: string
  /** Côté long cible en px ; null = taille canvas actuelle. */
  longEdge: number | null
  hint: string
}

export const EXPORT_RESOLUTION_PRESETS: readonly ExportResolutionPreset[] = [
  {
    id: 'viewport',
    label: 'Vue actuelle',
    longEdge: null,
    hint: 'Taille du canevas à l’écran',
  },
  {
    id: '1080p',
    label: '1080p',
    longEdge: 1920,
    hint: 'Full HD — 1920 px sur le grand côté',
  },
  {
    id: '2k',
    label: '2K',
    longEdge: 2560,
    hint: 'QHD — idéal pour bien voir le stand',
  },
  {
    id: '4k',
    label: '4K',
    longEdge: 3840,
    hint: 'UHD — sous le plafond 4096 px de l’app',
  },
  {
    id: 'custom',
    label: 'Personnalisé',
    longEdge: null,
    hint: `Largeur libre, max ${EXPORT_MAX_LONG_EDGE} px`,
  },
] as const

export type ExportSize = {
  width: number
  height: number
}

export type CaptureViewOptions = {
  /** Preset résolution (défaut 2K). */
  resolution?: ExportResolutionId
  /** Côté long custom (px), utilisé si resolution = custom. */
  customLongEdge?: number
  format?: ExportImageFormat
  /** 0–1, JPEG uniquement. */
  jpegQuality?: number
}

export type CaptureViewResult = {
  dataUrl: string
  width: number
  height: number
  mime: 'image/png' | 'image/jpeg'
  extension: 'png' | 'jpg'
}

export type ExportViewOptions = CaptureViewOptions & {
  filename?: string
}

/** @deprecated Prefer CaptureViewOptions — conservé pour les appels PNG directs. */
export type ExportPngOptions = {
  filename?: string
  resolution?: ExportResolutionId
  customLongEdge?: number
}

function clampLongEdge(value: number): number {
  if (!Number.isFinite(value)) return 1920
  return Math.max(640, Math.min(EXPORT_MAX_LONG_EDGE, Math.round(value)))
}

/**
 * Calcule la taille d’export en respectant le ratio du canevas.
 * Plafonne au max app (4096) sur le grand côté.
 */
export function resolveExportSize(
  canvasWidth: number,
  canvasHeight: number,
  resolution: ExportResolutionId = '2k',
  customLongEdge?: number,
): ExportSize {
  const srcW = Math.max(1, Math.round(canvasWidth))
  const srcH = Math.max(1, Math.round(canvasHeight))
  const aspect = srcW / srcH

  let longEdge: number
  if (resolution === 'viewport') {
    longEdge = Math.max(srcW, srcH)
  } else if (resolution === 'custom') {
    longEdge = clampLongEdge(customLongEdge ?? 2560)
  } else {
    const preset = EXPORT_RESOLUTION_PRESETS.find((p) => p.id === resolution)
    longEdge = clampLongEdge(preset?.longEdge ?? 2560)
  }

  longEdge = Math.min(longEdge, EXPORT_MAX_LONG_EDGE)

  let width: number
  let height: number
  if (aspect >= 1) {
    width = longEdge
    height = Math.max(1, Math.round(longEdge / aspect))
  } else {
    height = longEdge
    width = Math.max(1, Math.round(longEdge * aspect))
  }

  // Sécurité si le petit côté dépasse encore le plafond (ratio extrême).
  const maxSide = Math.max(width, height)
  if (maxSide > EXPORT_MAX_LONG_EDGE) {
    const scale = EXPORT_MAX_LONG_EDGE / maxSide
    width = Math.max(1, Math.round(width * scale))
    height = Math.max(1, Math.round(height * scale))
  }

  return { width, height }
}

function mimeForFormat(
  format: ExportImageFormat,
): CaptureViewResult['mime'] {
  return format === 'jpeg' ? 'image/jpeg' : 'image/png'
}

function extensionForFormat(
  format: ExportImageFormat,
): CaptureViewResult['extension'] {
  return format === 'jpeg' ? 'jpg' : 'png'
}

/**
 * Capture la vue 3D à la résolution demandée.
 * Requiert `preserveDrawingBuffer: true` sur le Canvas R3F.
 */
export function captureView(
  options?: CaptureViewOptions,
): CaptureViewResult | null {
  const { canvas, gl, scene, camera } = sceneBridge
  if (!canvas || !gl || !scene || !camera) return null

  const format: ExportImageFormat = options?.format ?? 'png'
  const resolution: ExportResolutionId = options?.resolution ?? '2k'
  const jpegQuality = Math.min(
    1,
    Math.max(0.5, options?.jpegQuality ?? DEFAULT_JPEG_QUALITY),
  )

  const cssW = canvas.clientWidth || canvas.width
  const cssH = canvas.clientHeight || canvas.height
  const target = resolveExportSize(
    cssW,
    cssH,
    resolution,
    options?.customLongEdge,
  )

  const prevSize = new Vector2()
  gl.getSize(prevSize)
  const prevPR = gl.getPixelRatio()
  const persp =
    'isPerspectiveCamera' in camera &&
    (camera as PerspectiveCamera).isPerspectiveCamera
      ? (camera as PerspectiveCamera)
      : null
  const prevAspect = persp?.aspect ?? null

  try {
    gl.setPixelRatio(1)
    gl.setSize(target.width, target.height, false)
    if (persp) {
      persp.aspect = target.width / target.height
      persp.updateProjectionMatrix()
    }
    gl.render(scene, camera)

    const mime = mimeForFormat(format)
    const dataUrl =
      format === 'jpeg'
        ? canvas.toDataURL(mime, jpegQuality)
        : canvas.toDataURL(mime)

    if (!dataUrl || dataUrl === 'data:,') return null

    return {
      dataUrl,
      width: target.width,
      height: target.height,
      mime,
      extension: extensionForFormat(format),
    }
  } catch (err) {
    console.warn('[exportView] capture failed', err)
    return null
  } finally {
    gl.setPixelRatio(prevPR)
    gl.setSize(prevSize.x, prevSize.y, false)
    if (persp && prevAspect != null) {
      persp.aspect = prevAspect
      persp.updateProjectionMatrix()
    }
    try {
      gl.render(scene, camera)
    } catch {
      // ignore restore flush
    }
  }
}

/** Capture PNG (compat). */
export function captureViewPng(
  options?: Pick<CaptureViewOptions, 'resolution' | 'customLongEdge'>,
): string | null {
  const result = captureView({ ...options, format: 'png' })
  return result?.dataUrl ?? null
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  const lower = filename.toLowerCase()
  const hasExt =
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg')
  a.download = hasExt ? filename : `${filename}.png`
  a.click()
}

export function exportView(options?: ExportViewOptions): boolean {
  const result = captureView(options)
  if (!result) return false
  const name = options?.filename ?? 'stand-vue'
  downloadDataUrl(
    result.dataUrl,
    `${safeFilename(name)}.${result.extension}`,
  )
  return true
}

/** Export PNG (compat toolbar / tests). */
export function exportViewPng(options?: ExportPngOptions): boolean {
  return exportView({
    filename: options?.filename,
    resolution: options?.resolution ?? 'viewport',
    customLongEdge: options?.customLongEdge,
    format: 'png',
  })
}
