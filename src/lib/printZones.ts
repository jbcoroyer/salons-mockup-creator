import type { OpenSide, PrintZone, Wall } from '@/presets'

/** DPI d’impression estimé (pixels d’origine / taille zone). */
export function zoneDpi(
  zone: PrintZone,
  originalWidth: number,
  originalHeight: number,
): { dpiX: number; dpiY: number; dpi: number } {
  const inchW = zone.width / 2.54
  const inchH = zone.height / 2.54
  const dpiX = inchW > 0 ? originalWidth / inchW : 0
  const dpiY = inchH > 0 ? originalHeight / inchH : 0
  return { dpiX, dpiY, dpi: Math.min(dpiX, dpiY) }
}

/** Seuil soft pour grands formats (grand format ≈ 100–150 dpi). */
export const LOW_DPI_THRESHOLD = 100

export function isLowDpi(dpi: number): boolean {
  return dpi > 0 && dpi < LOW_DPI_THRESHOLD
}

export function wallLength(wall: Wall): number {
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  return Math.hypot(x1 - x0, z1 - z0)
}

export function wallRotationY(wall: Wall): number {
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  return Math.atan2(x1 - x0, z1 - z0)
}

/**
 * Sens local +X (épaisseur) vers l’intérieur du stand.
 * Aligné avec Superstructure / WallMesh.
 */
export function aisleLocalSign(side: OpenSide | undefined): number {
  if (side === 'back' || side === 'left') return 1
  return -1
}

export function createFullWallZone(wall: Wall): PrintZone {
  const len = wallLength(wall)
  return {
    id: `zone-${wall.id}-full-${crypto.randomUUID().slice(0, 6)}`,
    face: 'front',
    x: 0,
    y: 0,
    width: Math.max(10, len),
    height: Math.max(10, wall.height),
    label: 'Mur entier',
    fit: 'cover',
    offset: [0, 0],
    scale: 1,
  }
}

/**
 * Reprojette les zones d’un mur vers de nouvelles dimensions face.
 * « Mur entier » reste plein ; le reste est mis à l’échelle puis clampé.
 */
export function remapPrintZones(
  zones: PrintZone[],
  oldLen: number,
  oldHeight: number,
  newLen: number,
  newHeight: number,
): PrintZone[] {
  if (zones.length === 0) return []
  const safeOldLen = Math.max(oldLen, 1)
  const safeOldH = Math.max(oldHeight, 1)
  const sx = newLen / safeOldLen
  const sy = newHeight / safeOldH

  return zones.map((z) => {
    const wasFull =
      Math.abs(z.width - safeOldLen) < 1.5 &&
      Math.abs(z.height - safeOldH) < 1.5 &&
      z.x < 1.5 &&
      z.y < 1.5

    if (wasFull) {
      return {
        ...z,
        x: 0,
        y: 0,
        width: Math.max(10, newLen),
        height: Math.max(10, newHeight),
      }
    }

    let width = Math.min(Math.max(z.width * sx, 5), newLen)
    let height = Math.min(Math.max(z.height * sy, 5), newHeight)
    let x = Math.min(Math.max(z.x * sx, 0), Math.max(0, newLen - width))
    let y = Math.min(Math.max(z.y * sy, 0), Math.max(0, newHeight - height))
    return { ...z, x, y, width, height }
  })
}

/** Recopie / remap les zones depuis d’anciens murs (même `side`). */
export function transferZonesBySide(
  nextWalls: Wall[],
  prevWalls: Wall[],
): Wall[] {
  const prevBySide = new Map(
    prevWalls.filter((w) => w.side).map((w) => [w.side!, w]),
  )
  return nextWalls.map((wall) => {
    if (!wall.side) return wall
    const prev = prevBySide.get(wall.side)
    if (!prev || prev.printZones.length === 0) return wall
    return {
      ...wall,
      printZones: remapPrintZones(
        prev.printZones,
        wallLength(prev),
        prev.height,
        wallLength(wall),
        wall.height,
      ),
    }
  })
}

export function createRectZone(
  wall: Wall,
  partial?: Partial<Pick<PrintZone, 'x' | 'y' | 'width' | 'height' | 'label'>>,
): PrintZone {
  const len = wallLength(wall)
  const width = Math.min(partial?.width ?? Math.min(120, len * 0.45), len)
  const height = Math.min(partial?.height ?? Math.min(150, wall.height * 0.55), wall.height)
  const x = Math.min(
    Math.max(partial?.x ?? (len - width) / 2, 0),
    Math.max(0, len - width),
  )
  const y = Math.min(
    Math.max(partial?.y ?? (wall.height - height) / 2, 0),
    Math.max(0, wall.height - height),
  )
  return {
    id: `zone-${wall.id}-rect-${crypto.randomUUID().slice(0, 6)}`,
    face: 'front',
    x,
    y,
    width,
    height,
    label: partial?.label ?? 'Panneau',
    fit: 'cover',
    offset: [0, 0],
    scale: 1,
  }
}

/**
 * Convertit un point local mur (x=épaisseur, y=hauteur depuis centre,
 * z=longueur depuis centre) en coords zone (origine bas-gauche face).
 */
export function localHitToFaceCm(
  localY: number,
  localZ: number,
  wall: Wall,
): { x: number; y: number } {
  const len = wallLength(wall)
  const x = localZ + len / 2
  const y = localY + wall.height / 2
  return { x, y }
}

/** Trouve la zone qui contient un point face (cm), sinon null. */
export function findZoneAt(
  wall: Wall,
  faceX: number,
  faceY: number,
): PrintZone | null {
  const zones = [...wall.printZones].reverse()
  for (const z of zones) {
    if (
      faceX >= z.x &&
      faceX <= z.x + z.width &&
      faceY >= z.y &&
      faceY <= z.y + z.height
    ) {
      return z
    }
  }
  return null
}

/** Densité d’affichage zone (~20 px/cm) — plafonnée à 4096 px. */
export const ZONE_PX_PER_CM = 20
export const ZONE_MAX_PX = 4096

export function zoneTexturePixelSize(
  zoneWidthCm: number,
  zoneHeightCm: number,
  pxPerCm = ZONE_PX_PER_CM,
  maxPx = ZONE_MAX_PX,
): { outW: number; outH: number } {
  let outW = Math.max(1, Math.round(zoneWidthCm * pxPerCm))
  let outH = Math.max(1, Math.round(zoneHeightCm * pxPerCm))
  const long = Math.max(outW, outH)
  if (long > maxPx) {
    const s = maxPx / long
    outW = Math.max(1, Math.round(outW * s))
    outH = Math.max(1, Math.round(outH * s))
  }
  return { outW, outH }
}

/**
 * Dessine le visuel dans un canvas zone (cover/contain + offset/zoom).
 * offset : −1…1 relatif ; scale : zoom autour du centre.
 * Résolution ≈ 20 px/cm, plafond 4096.
 */
export function bakeZoneCanvas(
  image: HTMLImageElement,
  zoneWidthCm: number,
  zoneHeightCm: number,
  fit: PrintZone['fit'],
  offset: [number, number],
  scale: number,
  pixelSize?: number,
): HTMLCanvasElement {
  const { outW, outH } =
    pixelSize != null
      ? {
          outW:
            zoneWidthCm >= zoneHeightCm
              ? pixelSize
              : Math.round(pixelSize * (zoneWidthCm / zoneHeightCm)),
          outH:
            zoneWidthCm >= zoneHeightCm
              ? Math.round(pixelSize / (zoneWidthCm / zoneHeightCm))
              : pixelSize,
        }
      : zoneTexturePixelSize(zoneWidthCm, zoneHeightCm)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, outW)
  canvas.height = Math.max(1, outH)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.fillStyle = '#f0ebe3'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const imgW = image.naturalWidth
  const imgH = image.naturalHeight
  const imgAspect = imgW / imgH
  const zoneAspect = zoneWidthCm / Math.max(zoneHeightCm, 0.01)

  let drawW: number
  let drawH: number
  if (fit === 'stretch') {
    drawW = canvas.width
    drawH = canvas.height
  } else if (fit === 'contain') {
    if (imgAspect > zoneAspect) {
      drawW = canvas.width
      drawH = canvas.width / imgAspect
    } else {
      drawH = canvas.height
      drawW = canvas.height * imgAspect
    }
  } else {
    // cover
    if (imgAspect > zoneAspect) {
      drawH = canvas.height
      drawW = canvas.height * imgAspect
    } else {
      drawW = canvas.width
      drawH = canvas.width / imgAspect
    }
  }

  const zoom = Math.max(0.2, scale)
  drawW *= zoom
  drawH *= zoom

  const ox = offset[0] * canvas.width * 0.35
  const oy = -offset[1] * canvas.height * 0.35
  const dx = (canvas.width - drawW) / 2 + ox
  const dy = (canvas.height - drawH) / 2 + oy

  ctx.drawImage(image, dx, dy, drawW, drawH)
  return canvas
}
