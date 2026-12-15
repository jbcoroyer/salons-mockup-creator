import type { Stand } from '@/presets'
import { captureView } from '@/lib/exportView'
import { sceneBridge } from '@/scene/CameraBridge'

/** Côté long cible vignette hub (px). */
export const THUMBNAIL_LONG_EDGE = 480

/** Qualité JPEG vignette (léger pour IndexedDB). */
export const THUMBNAIL_JPEG_QUALITY = 0.72

export type StandThumbnailInput = Pick<
  Stand,
  'widthAxis' | 'depthAxis' | 'walls' | 'furniture' | 'openSides'
>

/**
 * Rendu simplifié du stand (vue ¾) — sans WebGL.
 * Utilise uniquement les cotes déjà présentes sur le stand (pas d’invention métier).
 */
export function renderStandThumbnailBlob(
  stand: StandThumbnailInput,
  options?: { width?: number; height?: number; quality?: number },
): Promise<Blob> {
  const width = options?.width ?? THUMBNAIL_LONG_EDGE
  const height = options?.height ?? Math.round(THUMBNAIL_LONG_EDGE * 0.62)
  const quality = options?.quality ?? THUMBNAIL_JPEG_QUALITY

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return Promise.reject(new Error('Canvas 2D indisponible'))
  }

  drawStandThumbnail(ctx, stand, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Export vignette impossible'))
        else resolve(blob)
      },
      'image/jpeg',
      quality,
    )
  })
}

/** Dessin synchrone — exposé pour tests. */
export function drawStandThumbnail(
  ctx: CanvasRenderingContext2D,
  stand: StandThumbnailInput,
  width: number,
  height: number,
): void {
  const wCm = Math.max(1, stand.widthAxis)
  const dCm = Math.max(1, stand.depthAxis)

  // Fond clay
  const bg = ctx.createLinearGradient(0, 0, width, height)
  bg.addColorStop(0, '#f3ebe1')
  bg.addColorStop(0.55, '#ebe2d6')
  bg.addColorStop(1, '#e0d4c4')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  // Soft vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    height * 0.1,
    width * 0.5,
    height * 0.5,
    height * 0.85,
  )
  vig.addColorStop(0, 'rgba(255,255,255,0)')
  vig.addColorStop(1, 'rgba(80,60,40,0.08)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, width, height)

  // Projection isométrique légère (x,z,y cm → canvas)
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
  const wallH = 250 // cm — hauteur visuelle indicative (pas une cote métier affichée)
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
  const spanX = Math.max(1, maxX - minX)
  const spanY = Math.max(1, maxY - minY)
  const pad = Math.min(width, height) * 0.14
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY)
  const ox = width / 2 - ((minX + maxX) / 2) * scale
  const oy = height / 2 - ((minY + maxY) / 2) * scale + height * 0.04

  const toScreen = (p: { x: number; y: number }) => ({
    x: p.x * scale + ox,
    y: p.y * scale + oy,
  })

  const floor = corners.map(toScreen)
  const open = new Set(stand.openSides ?? [])
  const sidesFromWalls = stand.walls
    .map((w) => w.side)
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
  const sidesPresent = new Set(
    sidesFromWalls.length > 0
      ? sidesFromWalls
      : (['front', 'back', 'left', 'right'] as const).filter(
          (s) => !open.has(s),
        ),
  )

  // Ombre sol
  ctx.beginPath()
  ctx.moveTo(floor[0]!.x, floor[0]!.y + 6)
  for (let i = 1; i < floor.length; i++) {
    ctx.lineTo(floor[i]!.x, floor[i]!.y + 6)
  }
  ctx.closePath()
  ctx.fillStyle = 'rgba(70,55,40,0.12)'
  ctx.fill()

  // Sol (moquette soft)
  ctx.beginPath()
  ctx.moveTo(floor[0]!.x, floor[0]!.y)
  for (let i = 1; i < floor.length; i++) {
    ctx.lineTo(floor[i]!.x, floor[i]!.y)
  }
  ctx.closePath()
  const floorGrad = ctx.createLinearGradient(
    floor[0]!.x,
    floor[0]!.y,
    floor[2]!.x,
    floor[2]!.y,
  )
  floorGrad.addColorStop(0, '#c9a88a')
  floorGrad.addColorStop(1, '#b89574')
  ctx.fillStyle = floorGrad
  ctx.fill()

  // Murs bois — faces présentes uniquement
  type Face = {
    side: 'front' | 'back' | 'left' | 'right'
    a: number
    b: number
  }
  const faces: Face[] = [
    { side: 'front', a: 0, b: 1 }, // −Z
    { side: 'right', a: 1, b: 2 }, // +X
    { side: 'back', a: 2, b: 3 }, // +Z
    { side: 'left', a: 3, b: 0 }, // −X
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
    const warm =
      face.side === 'back' || face.side === 'left' ? '#e8d5b8' : '#dcc4a0'
    ctx.fillStyle = warm
    ctx.fill()
    ctx.strokeStyle = 'rgba(90,70,45,0.22)'
    ctx.lineWidth = 1
    ctx.stroke()
  }

  // Contour sol
  ctx.beginPath()
  ctx.moveTo(floor[0]!.x, floor[0]!.y)
  for (let i = 1; i < floor.length; i++) {
    ctx.lineTo(floor[i]!.x, floor[i]!.y)
  }
  ctx.closePath()
  ctx.strokeStyle = 'rgba(70,55,40,0.28)'
  ctx.lineWidth = 1.25
  ctx.stroke()

  // Mobilier simplifié (pastilles) — positions réelles du projet
  const furniture = stand.furniture ?? []
  for (const f of furniture) {
    if (f.hidden) continue
    const p = toScreen(iso(f.x, f.z, 40))
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, 5, 3.2, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(70,55,40,0.25)'
    ctx.lineWidth = 0.8
    ctx.stroke()
  }
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return res.blob()
}

/**
 * Capture WebGL si la scène est prête, sinon rendu simplifié.
 */
export async function buildProjectThumbnailBlob(
  stand: StandThumbnailInput,
): Promise<Blob> {
  const captured = captureView({
    resolution: 'custom',
    customLongEdge: THUMBNAIL_LONG_EDGE,
    format: 'jpeg',
    jpegQuality: THUMBNAIL_JPEG_QUALITY,
  })
  if (captured?.dataUrl) {
    try {
      return await dataUrlToBlob(captured.dataUrl)
    } catch {
      /* fallback */
    }
  }
  return renderStandThumbnailBlob(stand)
}

/** true si une capture WebGL est possible maintenant. */
export function canCaptureSceneThumbnail(): boolean {
  return Boolean(
    sceneBridge.canvas && sceneBridge.gl && sceneBridge.scene && sceneBridge.camera,
  )
}
