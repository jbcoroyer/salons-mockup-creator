import type { Stand } from '@/presets'
import { captureView } from '@/lib/exportView'
import { sceneBridge } from '@/scene/CameraBridge'
import { useEditorStore } from '@/store/editorStore'
import type { CameraMode } from '@/lib/projectTypes'

/** Côté long cible vignette hub (px). */
export const THUMBNAIL_LONG_EDGE = 640

/** Qualité JPEG vignette. */
export const THUMBNAIL_JPEG_QUALITY = 0.84

export type StandThumbnailInput = Pick<
  Stand,
  'widthAxis' | 'depthAxis' | 'walls' | 'furniture' | 'openSides'
>

/** true si une capture WebGL est possible maintenant. */
export function canCaptureSceneThumbnail(): boolean {
  return Boolean(
    sceneBridge.canvas &&
      sceneBridge.gl &&
      sceneBridge.scene &&
      sceneBridge.camera,
  )
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return res.blob()
}

function waitFrames(ms = 120): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.setTimeout(resolve, ms)
      })
    })
  })
}

/**
 * Capture le canvas WebGL en vue ¾ (preset `corner`).
 * Passe par le CameraRig R3F pour garder lumières / postprocess.
 * Retourne null si la scène n’est pas prête — jamais de schéma 2D.
 */
export async function captureSceneThumbnailBlob(): Promise<Blob | null> {
  if (!canCaptureSceneThumbnail()) return null

  const store = useEditorStore.getState()
  const prevMode: CameraMode = store.cameraMode
  const switched = prevMode !== 'corner'

  try {
    if (switched) {
      store.setCameraMode('corner')
      await waitFrames(180)
    } else {
      await waitFrames(60)
    }

    if (!canCaptureSceneThumbnail()) return null

    const captured = captureView({
      resolution: 'custom',
      customLongEdge: THUMBNAIL_LONG_EDGE,
      format: 'jpeg',
      jpegQuality: THUMBNAIL_JPEG_QUALITY,
    })
    if (!captured?.dataUrl || captured.dataUrl === 'data:,') return null
    return await dataUrlToBlob(captured.dataUrl)
  } catch (err) {
    console.warn('[projectThumbnail] WebGL capture failed', err)
    return null
  } finally {
    if (switched) {
      useEditorStore.getState().setCameraMode(prevMode)
    }
  }
}

/**
 * Vignette hub : uniquement capture WebGL.
 * null si la scène n’est pas montée.
 */
export async function buildProjectThumbnailBlob(
  _stand?: StandThumbnailInput,
): Promise<Blob | null> {
  return captureSceneThumbnailBlob()
}

/**
 * @deprecated Tests unitaires seulement — ne plus stocker comme vignette hub.
 */
export function drawStandThumbnail(
  ctx: CanvasRenderingContext2D,
  stand: StandThumbnailInput,
  width: number,
  height: number,
): void {
  const wCm = Math.max(1, stand.widthAxis)
  const dCm = Math.max(1, stand.depthAxis)

  const bg = ctx.createLinearGradient(0, 0, width, height)
  bg.addColorStop(0, '#f3ebe1')
  bg.addColorStop(1, '#e0d4c4')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  const cos = Math.cos(Math.PI / 6)
  const sin = Math.sin(Math.PI / 6)
  const iso = (x: number, z: number, y = 0) => ({
    x: (x - z) * cos,
    y: (x + z) * sin - y,
  })
  const corners = [
    iso(-wCm / 2, -dCm / 2),
    iso(wCm / 2, -dCm / 2),
    iso(wCm / 2, dCm / 2),
    iso(-wCm / 2, dCm / 2),
  ]
  const wallH = 250
  const topCorners = [
    iso(-wCm / 2, -dCm / 2, wallH),
    iso(wCm / 2, -dCm / 2, wallH),
    iso(wCm / 2, dCm / 2, wallH),
    iso(-wCm / 2, dCm / 2, wallH),
  ]
  const all = [...corners, ...topCorners]
  const minX = Math.min(...all.map((p) => p.x))
  const maxX = Math.max(...all.map((p) => p.x))
  const minY = Math.min(...all.map((p) => p.y))
  const maxY = Math.max(...all.map((p) => p.y))
  const pad = Math.min(width, height) * 0.14
  const scale = Math.min(
    (width - pad * 2) / Math.max(1, maxX - minX),
    (height - pad * 2) / Math.max(1, maxY - minY),
  )
  const ox = width / 2 - ((minX + maxX) / 2) * scale
  const oy = height / 2 - ((minY + maxY) / 2) * scale + height * 0.04
  const toScreen = (p: { x: number; y: number }) => ({
    x: p.x * scale + ox,
    y: p.y * scale + oy,
  })
  const floor = corners.map(toScreen)
  ctx.beginPath()
  ctx.moveTo(floor[0]!.x, floor[0]!.y)
  for (let i = 1; i < floor.length; i++) ctx.lineTo(floor[i]!.x, floor[i]!.y)
  ctx.closePath()
  ctx.fillStyle = '#c9a88a'
  ctx.fill()

  const open = new Set(stand.openSides ?? [])
  const sidesFromWalls = stand.walls
    .map((w) => w.side)
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
  const sidesPresent = new Set(
    sidesFromWalls.length > 0
      ? sidesFromWalls
      : (['front', 'back', 'left', 'right'] as const).filter((s) => !open.has(s)),
  )
  const faces = [
    { side: 'front' as const, a: 0, b: 1 },
    { side: 'right' as const, a: 1, b: 2 },
    { side: 'back' as const, a: 2, b: 3 },
    { side: 'left' as const, a: 3, b: 0 },
  ]
  for (const face of faces) {
    if (!sidesPresent.has(face.side)) continue
    const b0 = toScreen(corners[face.a]!)
    const b1 = toScreen(corners[face.b]!)
    const t1 = toScreen(topCorners[face.b]!)
    const t0 = toScreen(topCorners[face.a]!)
    ctx.beginPath()
    ctx.moveTo(b0.x, b0.y)
    ctx.lineTo(b1.x, b1.y)
    ctx.lineTo(t1.x, t1.y)
    ctx.lineTo(t0.x, t0.y)
    ctx.closePath()
    ctx.fillStyle = '#e8d5b8'
    ctx.fill()
  }
  void height
}
