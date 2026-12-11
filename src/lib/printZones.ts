import type { OpenSide, PrintZone, ShowPreset, Wall } from '@/presets'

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

function wallPlinth(wall: Wall, preset?: ShowPreset): number {
  if (!preset) return 0
  if (wall.side === 'back' || wall.side === 'front') {
    return preset.backWall.plinth ?? 0
  }
  return preset.sideWall.plinth ?? preset.backWall.plinth ?? 0
}

/**
 * Zone imprimable nette : hors plinthe, plafonnée à maxPrintHeight,
 * hors coin caché (inset start/end = épaisseur mur adjacent).
 */
export function printableArea(
  wall: Wall,
  preset?: ShowPreset,
  opts?: { insetStart?: number; insetEnd?: number; adjoiningThickness?: number },
): { x: number; y: number; width: number; height: number } {
  const len = Math.max(1, wallLength(wall))
  const insetStart =
    opts?.insetStart ?? opts?.adjoiningThickness ?? 0
  const insetEnd = opts?.insetEnd ?? 0
  const x = Math.min(Math.max(0, insetStart), len - 10)
  const width = Math.max(10, len - x - Math.max(0, insetEnd))

  const plinth = wallPlinth(wall, preset)
  const y = Math.min(Math.max(0, plinth), wall.height - 10)
  const maxPrint = preset?.maxPrintHeight ?? wall.height
  const height = Math.max(
    10,
    Math.min(wall.height - y, maxPrint, wall.height - y),
  )
  return { x, y, width, height }
}

export function createFullWallZone(
  wall: Wall,
  preset?: ShowPreset,
  opts?: {
    insetStart?: number
    insetEnd?: number
    adjoiningThickness?: number
    fit?: PrintZone['fit']
  },
): PrintZone {
  const area = printableArea(wall, preset, opts)
  return {
    id: `zone-${wall.id}-full-${crypto.randomUUID().slice(0, 6)}`,
    face: 'front',
    x: area.x,
    y: area.y,
    width: area.width,
    height: area.height,
    label: 'Mur entier',
    kind: 'full',
    fit: opts?.fit ?? 'cover',
    offset: [0, 0],
    scale: 1,
  }
}

/**
 * Reprojette les zones : panels = taille fixe (cm) ; full = refill printable.
 */
export function remapPrintZones(
  zones: PrintZone[],
  oldLen: number,
  oldHeight: number,
  newLen: number,
  newHeight: number,
  opts?: {
    preset?: ShowPreset
    insetStart?: number
    insetEnd?: number
    adjoiningThickness?: number
  },
): PrintZone[] {
  if (zones.length === 0) return []
  const safeOldLen = Math.max(oldLen, 1)
  const safeOldH = Math.max(oldHeight, 1)

  return zones.map((z) => {
    const kind: PrintZone['kind'] =
      z.kind ??
      (Math.abs(z.width - safeOldLen) < 1.5 &&
      Math.abs(z.height - safeOldH) < 1.5 &&
      z.x < 1.5 &&
      z.y < 1.5
        ? 'full'
        : 'panel')

    if (kind === 'full') {
      const fakeWall: Wall = {
        id: 'remap',
        kind: 'back',
        start: [0, 0],
        end: [newLen, 0],
        height: newHeight,
        thickness: 8,
        material: 'remap',
        printZones: [],
      }
      const area = printableArea(fakeWall, opts?.preset, opts)
      return {
        ...z,
        kind: 'full',
        x: area.x,
        y: area.y,
        width: area.width,
        height: area.height,
        cropped: false,
      }
    }

    // Panel : taille fixe, clamp position dans le nouveau mur
    const width = Math.min(Math.max(z.width, 5), newLen)
    const height = Math.min(Math.max(z.height, 5), newHeight)
    const x = Math.min(Math.max(z.x, 0), Math.max(0, newLen - width))
    const y = Math.min(Math.max(z.y, 0), Math.max(0, newHeight - height))
    const cropped =
      width < z.width - 0.5 ||
      height < z.height - 0.5 ||
      x !== z.x ||
      y !== z.y
    return {
      ...z,
      kind: 'panel',
      x,
      y,
      width,
      height,
      cropped: cropped || undefined,
    }
  })
}

/** Recopie / remap les zones depuis d’anciens murs (même `side`). */
export function transferZonesBySide(
  nextWalls: Wall[],
  prevWalls: Wall[],
  preset?: ShowPreset,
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
        { preset },
      ),
    }
  })
}

export function createRectZone(
  wall: Wall,
  partial?: Partial<Pick<PrintZone, 'x' | 'y' | 'width' | 'height' | 'label'>>,
  preset?: ShowPreset,
): PrintZone {
  const area = printableArea(wall, preset)
  const width = Math.min(
    partial?.width ?? Math.min(120, area.width * 0.45),
    area.width,
  )
  const height = Math.min(
    partial?.height ?? Math.min(150, area.height * 0.55),
    area.height,
  )
  const x = Math.min(
    Math.max(partial?.x ?? area.x + (area.width - width) / 2, area.x),
    Math.max(area.x, area.x + area.width - width),
  )
  const y = Math.min(
    Math.max(partial?.y ?? area.y + (area.height - height) / 2, area.y),
    Math.max(area.y, area.y + area.height - height),
  )
  return {
    id: `zone-${wall.id}-rect-${crypto.randomUUID().slice(0, 6)}`,
    face: 'front',
    x,
    y,
    width,
    height,
    label: partial?.label ?? 'Panneau',
    kind: 'panel',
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

  // Fond neutre (letterbox contain) — pas un gris « trou »
  ctx.fillStyle = fit === 'contain' ? '#ffffff' : '#f0ebe3'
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
