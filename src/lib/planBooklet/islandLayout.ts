import type { DraftBooth, PlanSheetDraft } from '@/lib/planBooklet/sheetDraft'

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

export type IslandSceneModel = {
  islandWidth: number
  islandDepth: number
  wallHeight: number | null
  wallThickness: number | null
  booths: PlacedBooth[]
  pending: string[]
  blockers: string[]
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
  const wallHeight = heightRaw && heightHasUnit ? lengthToCm(heightRaw, '') : null
  if (!heightRaw) {
    blockers.push('Indiquez la hauteur des cloisons.')
  } else if (wallHeight == null) {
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

  return {
    islandWidth: spanW,
    islandDepth: spanD,
    wallHeight: wallHeight,
    wallThickness,
    booths,
    pending: [...new Set(pending)],
    blockers,
  }
}
