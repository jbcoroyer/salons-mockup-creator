import type { DraftBooth, PlanSheetDraft } from '@/lib/planBooklet/sheetDraft'
import {
  VIV_ISLAND_ARCS,
  VIV_ISLAND_FURNITURE,
  VIV_ISLAND_LABELS,
  VIV_ISLAND_PDF,
  VIV_ISLAND_WALLS,
  type VivPlanFurniture,
} from '@/lib/planBooklet/vivIslandPlan'

export type OpenSide = 'gauche' | 'droite' | 'haut' | 'bas'

export type PlacedBooth = {
  id: string
  name: string
  isIdena: boolean
  x: number
  z: number
  width: number
  depth: number
  openSides: OpenSide[]
}

export type IslandWall = {
  x: number
  z: number
  width: number
  depth: number
  low?: boolean
}

export type IslandArc = {
  x: number
  z: number
  radius: number
  start: number
  end: number
}

export type IslandFurnitureKind =
  | 'table-round'
  | 'table-snack'
  | 'chair'
  | 'stool'
  | 'bin'
  | 'storage'
  | 'pod'
  | 'counter'
  | 'fridge'
  | 'screen'
  | 'db'

export type IslandFurniture = {
  kind: IslandFurnitureKind
  x: number
  z: number
  width: number
  depth: number
  rotation: number
}

export type IslandLabel = {
  name: string
  x: number
  z: number
  isIdena: boolean
}

export type IslandSceneModel = {
  islandWidth: number
  islandDepth: number
  wallHeight: number | null
  wallThickness: number | null
  booths: PlacedBooth[]
  walls: IslandWall[]
  arcs: IslandArc[]
  furniture: IslandFurniture[]
  labels: IslandLabel[]
  pending: string[]
  blockers: string[]
  fromPlan: boolean
}

function parseNumber(raw: string): number | null {
  const m = raw.replace(/\s/g, '').replace(',', '.').match(/-?\d+(?:\.\d+)?/)
  if (!m) return null
  const n = Number(m[0])
  return Number.isFinite(n) ? n : null
}

/** Convertit une cote lue vers des centimètres. Sans unité connue : null. */
export function lengthToCm(raw: string, unit: string): number | null {
  const n = parseNumber(raw)
  if (n == null) return null
  const lower = raw.toLowerCase()
  const u = unit.trim().toLowerCase()
  if (/\bcm\b/.test(lower)) return n
  if (/\bmm\b/.test(lower)) return n / 10
  if (/\bm\b/.test(lower) || /\bmètres?\b/.test(lower)) return n * 100
  if (u === 'cm') return n
  if (u === 'mm') return n / 10
  if (u === 'm' || u === 'mètre' || u === 'metres' || u === 'mètres') return n * 100
  return null
}

export function parseOpenSides(raw: string): OpenSide[] {
  const t = raw.toLowerCase()
  const sides: OpenSide[] = []
  if (/\bgauche\b|\bleft\b/.test(t)) sides.push('gauche')
  if (/\bdroite\b|\bright\b/.test(t)) sides.push('droite')
  if (/\bhaut\b|\bdessus\b|\barrière\b|\bback\b/.test(t)) sides.push('haut')
  if (/\bbas\b|\bdessous\b|\bavant\b|\bfront\b/.test(t)) sides.push('bas')
  return sides
}

function parsePair(raw: string): { a: number; b: number } | null {
  const parts = raw.split(/[×xX]/).map((p) => parseNumber(p))
  if (parts.length < 2 || parts[0] == null || parts[1] == null) return null
  return { a: parts[0], b: parts[1] }
}

function boothSizeCm(
  booth: DraftBooth,
  unit: string,
): { width: number; depth: number } | null {
  const width = lengthToCm(booth.width, unit)
  const depth = lengthToCm(booth.depth, unit)
  if (width == null || depth == null || width <= 0 || depth <= 0) return null
  return { width, depth }
}

function sideOf(booth: DraftBooth, booths: DraftBooth[]): 'left' | 'right' | 'center' {
  if (booths.length === 0) return 'center'
  const xs = booths.map((b) => b.pdfX)
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2
  if (booth.pdfX < mid - 8) return 'left'
  if (booth.pdfX > mid + 8) return 'right'
  return 'center'
}

function placeColumn(
  column: DraftBooth[],
  unit: string,
  islandDepth: number | null,
  xFor: (size: { width: number; depth: number }) => number,
  openFor: (booth: DraftBooth) => OpenSide[],
): { placed: PlacedBooth[]; pending: string[] } {
  const ordered = [...column].sort((a, b) => a.pdfY - b.pdfY)
  const placed: PlacedBooth[] = []
  const pending: string[] = []
  let fromBottom = 0
  let i = 0
  while (i < ordered.length) {
    const booth = ordered[i]!
    const size = boothSizeCm(booth, unit)
    if (!size) break
    placed.push({
      id: booth.id,
      name: booth.name,
      isIdena: booth.isIdena,
      x: xFor(size),
      z: fromBottom,
      width: size.width,
      depth: size.depth,
      openSides: openFor(booth),
    })
    fromBottom += size.depth
    i += 1
  }

  if (islandDepth != null) {
    let fromTop = islandDepth
    let j = ordered.length - 1
    while (j >= i) {
      const booth = ordered[j]!
      const size = boothSizeCm(booth, unit)
      if (!size) break
      fromTop -= size.depth
      placed.push({
        id: booth.id,
        name: booth.name,
        isIdena: booth.isIdena,
        x: xFor(size),
        z: fromTop,
        width: size.width,
        depth: size.depth,
        openSides: openFor(booth),
      })
      j -= 1
    }
    for (let k = i; k <= j; k += 1) {
      const booth = ordered[k]
      if (booth) pending.push(booth.name)
    }
  } else {
    for (let k = i; k < ordered.length; k += 1) {
      const booth = ordered[k]
      if (booth) pending.push(booth.name)
    }
  }

  return { placed, pending }
}

function isVivIslandDraft(draft: PlanSheetDraft): boolean {
  const island = draft.island.value.replace(/\s+/g, '')
  return (
    draft.salon.value === 'VIV Asia' &&
    draft.year.value === '2027' &&
    island === '5-1332'
  )
}

function pdfScale(islandWidth: number, islandDepth: number) {
  return {
    sx: islandWidth / (VIV_ISLAND_PDF.right - VIV_ISLAND_PDF.left),
    sz: islandDepth / (VIV_ISLAND_PDF.top - VIV_ISLAND_PDF.bottom),
  }
}

function pdfToIsland(
  pdfX: number,
  pdfY: number,
  islandDepth: number,
  sx: number,
  sz: number,
): { x: number; z: number } {
  return {
    x: (pdfX - VIV_ISLAND_PDF.left) * sx,
    z: islandDepth - (pdfY - VIV_ISLAND_PDF.bottom) * sz,
  }
}

function furnitureFromPlan(
  item: VivPlanFurniture,
  islandDepth: number,
  sx: number,
  sz: number,
): IslandFurniture | null {
  if (item.kind === 'chair' && item.faceX != null && item.faceY != null) {
    const dist = Math.hypot(item.pdfX - item.faceX, item.pdfY - item.faceY)
    if (dist < 16) return null
  }
  const pos = pdfToIsland(item.pdfX, item.pdfY, islandDepth, sx, sz)
  let rotation = 0
  if (item.faceX != null && item.faceY != null) {
    const face = pdfToIsland(item.faceX, item.faceY, islandDepth, sx, sz)
    rotation = Math.atan2(face.x - pos.x, face.z - pos.z)
  }
  const width =
    item.kind === 'table-round' ? 80 : Math.max(8, item.pdfW * sx)
  const depth =
    item.kind === 'table-round' ? 80 : Math.max(8, item.pdfD * sz)
  return {
    kind: item.kind,
    x: pos.x,
    z: pos.z,
    width,
    depth,
    rotation,
  }
}

/** Place le nom sur le stand, côté ouvert, pas dans la marge du plan. */
function standLabelX(
  labelX: number,
  islandWidth: number,
  walls: IslandWall[],
): number {
  const rails = walls
    .filter((wall) => wall.depth > wall.width * 4 && wall.depth > 400)
    .sort((a, b) => a.x - b.x)
  const leftInner = rails[0]?.x ?? islandWidth / 2
  const rightRail = rails[1]
  const rightInner = rightRail
    ? rightRail.x + rightRail.width
    : islandWidth / 2
  if (labelX < islandWidth / 2) return leftInner * 0.38
  return rightInner + (islandWidth - rightInner) * 0.78
}

function wallsFromPlan(
  islandWidth: number,
  islandDepth: number,
  thickness: number,
): IslandWall[] {
  const { sx, sz } = pdfScale(islandWidth, islandDepth)
  return VIV_ISLAND_WALLS.map((wall) => {
    const southWest = pdfToIsland(
      wall.pdfX,
      wall.pdfY,
      islandDepth,
      sx,
      sz,
    )
    const rawW = wall.pdfW * sx
    const rawD = wall.pdfD * sz
    const z0 = southWest.z - rawD
    if (rawW <= rawD) {
      const cx = southWest.x + rawW / 2
      return {
        x: cx - thickness / 2,
        z: z0,
        width: thickness,
        depth: rawD,
        low: wall.low,
      }
    }
    const cz = z0 + rawD / 2
    return {
      x: southWest.x,
      z: cz - thickness / 2,
      width: rawW,
      depth: thickness,
      low: wall.low,
    }
  })
}

function arcsFromPlan(islandDepth: number, sx: number, sz: number): IslandArc[] {
  return VIV_ISLAND_ARCS.map((arc) => {
    const center = pdfToIsland(arc.pdfCx, arc.pdfCy, islandDepth, sx, sz)
    const startPt = pdfToIsland(
      arc.pdfCx + Math.cos(arc.pdfStart) * arc.pdfR,
      arc.pdfCy + Math.sin(arc.pdfStart) * arc.pdfR,
      islandDepth,
      sx,
      sz,
    )
    const endPt = pdfToIsland(
      arc.pdfCx + Math.cos(arc.pdfEnd) * arc.pdfR,
      arc.pdfCy + Math.sin(arc.pdfEnd) * arc.pdfR,
      islandDepth,
      sx,
      sz,
    )
    return {
      x: center.x,
      z: center.z,
      radius: arc.pdfR * ((sx + sz) / 2),
      start: Math.atan2(startPt.z - center.z, startPt.x - center.x),
      end: Math.atan2(endPt.z - center.z, endPt.x - center.x),
    }
  })
}

function wallsFromBooths(
  booths: PlacedBooth[],
  islandDepth: number,
  thickness: number,
): IslandWall[] {
  const walls: IslandWall[] = []
  for (const booth of booths) {
    const open = new Set(booth.openSides)
    const zTop = islandDepth - (booth.z + booth.depth)
    if (!open.has('gauche')) {
      walls.push({
        x: booth.x,
        z: zTop,
        width: thickness,
        depth: booth.depth,
      })
    }
    if (!open.has('droite')) {
      walls.push({
        x: booth.x + booth.width - thickness,
        z: zTop,
        width: thickness,
        depth: booth.depth,
      })
    }
    if (!open.has('haut')) {
      walls.push({
        x: booth.x,
        z: zTop,
        width: booth.width,
        depth: thickness,
      })
    }
    if (!open.has('bas')) {
      walls.push({
        x: booth.x,
        z: zTop + booth.depth - thickness,
        width: booth.width,
        depth: thickness,
      })
    }
  }
  return walls
}

/**
 * Place l’îlot à partir des cotes de la fiche. Aucune cote manquante n’est inventée.
 * Repère : X vers la droite du plan, Z depuis le bas du plan.
 */
export function buildIslandScene(draft: PlanSheetDraft): IslandSceneModel {
  const blockers: string[] = []
  const unit = draft.unit.value.trim()
  if (!unit) blockers.push('Indiquez l’unité des cotes.')

  const pair = parsePair(draft.dimensions.value)
  if (!pair) blockers.push('Indiquez les cotes du stand IDENA.')

  if (!draft.openSides.value.trim()) {
    blockers.push('Indiquez les côtés ouverts.')
  }

  const heightRaw = draft.partitionHeight.value.trim()
  const heightHasUnit = /\b(m|cm|mm)\b/i.test(heightRaw)
  const readHeight = heightRaw && heightHasUnit ? lengthToCm(heightRaw, '') : null
  // Sans cote lue, les cloisons s’affichent à 2,50 m. La fiche reste vide.
  const wallHeight = readHeight ?? (heightRaw ? null : 250)
  if (heightRaw && wallHeight == null) {
    blockers.push('La hauteur des cloisons doit porter une unité (m ou cm).')
  }

  const thickRaw = draft.partitionThickness.value.trim()
  const wallThickness =
    thickRaw && /\b(m|cm|mm)\b/i.test(thickRaw) ? lengthToCm(thickRaw, '') : null
  if (heightRaw && !thickRaw) {
    blockers.push('Indiquez l’épaisseur des cloisons.')
  } else if (thickRaw && wallThickness == null) {
    blockers.push('L’épaisseur des cloisons doit porter une unité (cm ou m).')
  }

  const islandWidth = unit ? lengthToCm(draft.islandWidth.value, unit) : null
  const islandDepth = unit ? lengthToCm(draft.islandDepth.value, unit) : null

  const pending: string[] = []
  const booths: PlacedBooth[] = []

  const canPlace = blockers.length === 0 && pair && unit
  if (canPlace && pair) {
    const idenaW = lengthToCm(String(pair.a), unit)
    const idenaD = lengthToCm(String(pair.b), unit)
    const open = parseOpenSides(draft.openSides.value)

    const source =
      draft.booths.length > 0
        ? draft.booths.map((b) =>
            b.isIdena
              ? {
                  ...b,
                  width: b.width.trim() || String(pair.a),
                  depth: b.depth.trim() || String(pair.b),
                }
              : b,
          )
        : [
            {
              id: 'idena',
              name: 'IDENA',
              isIdena: true,
              area: draft.area.value,
              width: String(pair.a),
              depth: String(pair.b),
              pdfX: 0,
              pdfY: 0,
            } satisfies DraftBooth,
          ]

    if (idenaW == null || idenaD == null) {
      blockers.push('Les cotes IDENA ne peuvent pas être converties avec cette unité.')
    } else if (source.filter((b) => !b.isIdena).length === 0) {
      const only = source.find((b) => b.isIdena) ?? source[0]
      booths.push({
        id: only?.id ?? 'idena',
        name: only?.name || 'IDENA',
        isIdena: true,
        x: 0,
        z: 0,
        width: idenaW,
        depth: idenaD,
        openSides: open,
      })
    } else {
      const left = source.filter((b) => sideOf(b, source) === 'left')
      const right = source.filter((b) => sideOf(b, source) === 'right')
      const center = source.filter((b) => sideOf(b, source) === 'center')
      const openFor = (booth: DraftBooth) => (booth.isIdena ? open : [])

      const leftPlaced = placeColumn(
        left,
        unit,
        islandDepth,
        () => 0,
        openFor,
      )
      const rightPlaced = placeColumn(
        right,
        unit,
        islandDepth,
        (size) => (islandWidth ?? size.width) - size.width,
        openFor,
      )
      booths.push(...leftPlaced.placed, ...rightPlaced.placed)
      pending.push(...leftPlaced.pending, ...rightPlaced.pending)
      for (const b of center) pending.push(b.name)
    }
  }

  const spanW =
    islandWidth ??
    (booths.length > 0
      ? Math.max(...booths.map((b) => b.x + b.width))
      : 0)
  const spanD =
    islandDepth ??
    (booths.length > 0
      ? Math.max(...booths.map((b) => b.z + b.depth))
      : 0)

  const usePlan =
    blockers.length === 0 &&
    isVivIslandDraft(draft) &&
    spanW > 0 &&
    spanD > 0

  const walls =
    wallThickness && wallThickness > 0
      ? usePlan
        ? wallsFromPlan(spanW, spanD, wallThickness)
        : wallsFromBooths(booths, spanD, wallThickness)
      : []

  const furniture: IslandFurniture[] = []
  const labels: IslandLabel[] = []
  const arcs: IslandArc[] = []
  if (usePlan) {
    const { sx, sz } = pdfScale(spanW, spanD)
    arcs.push(...arcsFromPlan(spanD, sx, sz))
    for (const item of VIV_ISLAND_FURNITURE) {
      const placed = furnitureFromPlan(item, spanD, sx, sz)
      if (placed) furniture.push(placed)
    }
    for (const label of VIV_ISLAND_LABELS) {
      const pos = pdfToIsland(label.pdfX, label.pdfY, spanD, sx, sz)
      labels.push({
        name: label.name,
        x: standLabelX(pos.x, spanW, walls),
        z: pos.z,
        isIdena: label.isIdena,
      })
    }
  } else {
    for (const booth of booths) {
      labels.push({
        name: booth.name,
        x: booth.x + booth.width / 2,
        z: spanD - (booth.z + booth.depth / 2),
        isIdena: booth.isIdena,
      })
    }
  }

  return {
    islandWidth: spanW,
    islandDepth: spanD,
    wallHeight: wallHeight,
    wallThickness,
    booths,
    walls,
    arcs,
    furniture,
    labels,
    pending: [...new Set(pending)],
    blockers,
    fromPlan: usePlan,
  }
}
