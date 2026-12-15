import type {
  OpenSide,
  ShowPreset,
  Stand,
  Wall,
  WallMaterial,
} from '@/presets'
import { transferZonesBySide } from '@/lib/printZones'

export const SIDE_LABELS: Record<OpenSide, string> = {
  front: 'Façade',
  back: 'Fond',
  left: 'Gauche',
  right: 'Droite',
}

/** Quel coin du sol reste ouvert (L), ou façade seule (3 murs). */
export type OpenCorner =
  | 'none'
  | 'front-right'
  | 'front-left'
  | 'back-right'
  | 'back-left'

export const OPEN_CORNER_OPTIONS: {
  id: OpenCorner
  label: string
  hint: string
}[] = [
  {
    id: 'front-right',
    label: 'Avant · droite',
    hint: 'L classique, ouverture allée à droite',
  },
  {
    id: 'front-left',
    label: 'Avant · gauche',
    hint: 'L miroir, ouverture allée à gauche',
  },
  {
    id: 'back-right',
    label: 'Arrière · droite',
    hint: 'Coin arrière droit ouvert',
  },
  {
    id: 'back-left',
    label: 'Arrière · gauche',
    hint: 'Coin arrière gauche ouvert',
  },
  {
    id: 'none',
    label: 'Façade ouverte',
    hint: '3 murs — U ouvert sur l’allée',
  },
]

export function wallsForOpenCorner(corner: OpenCorner): OpenSide[] {
  switch (corner) {
    case 'none':
      return ['back', 'left', 'right']
    case 'front-right':
      return ['back', 'left']
    case 'front-left':
      return ['back', 'right']
    case 'back-right':
      return ['front', 'left']
    case 'back-left':
      return ['front', 'right']
  }
}

export function openSidesForCorner(corner: OpenCorner): OpenSide[] {
  const present = new Set(wallsForOpenCorner(corner))
  return (['front', 'back', 'left', 'right'] as OpenSide[]).filter(
    (s) => !present.has(s),
  )
}

/**
 * Extrémité ancrée (jointure).
 * - back/front : 'min' = gauche (−X), 'max' = droite (+X)
 * - left/right : 'min' = avant (−Z), 'max' = arrière (+Z)
 */
export type WallAnchor = 'min' | 'max'

export function anchorForWall(side: OpenSide, corner: OpenCorner): WallAnchor {
  switch (corner) {
    case 'front-right':
      if (side === 'back') return 'min'
      if (side === 'left') return 'max'
      break
    case 'front-left':
      if (side === 'back') return 'max'
      if (side === 'right') return 'max'
      break
    case 'back-right':
      if (side === 'front') return 'min'
      if (side === 'left') return 'min'
      break
    case 'back-left':
      if (side === 'front') return 'max'
      if (side === 'right') return 'min'
      break
    case 'none':
      if (side === 'back' || side === 'front') return 'min'
      if (side === 'left' || side === 'right') return 'max'
      break
  }
  return 'min'
}

/** Coin fermé (jointure des murs) pour un OpenCorner donné. */
export function closedCornerXZ(
  corner: OpenCorner,
  halfW: number,
  halfD: number,
): { x: number; z: number } | null {
  switch (corner) {
    case 'front-right':
      return { x: -halfW, z: halfD } // arrière-gauche
    case 'front-left':
      return { x: halfW, z: halfD }
    case 'back-right':
      return { x: -halfW, z: -halfD }
    case 'back-left':
      return { x: halfW, z: -halfD }
    case 'none':
      return null
  }
}

export function wallMaterialColor(material: WallMaterial | undefined): string {
  switch (material) {
    case 'whiteMelamine':
      return '#f2f3f5'
    case 'whiteMDF':
      return '#eef0f2'
    case 'lightWood':
      // Cool-neutral (désature le grain Wood087 warm)
      return '#bdb8ae'
    case 'rigidPanel':
      return '#f0f1f3'
    default:
      return '#eef0f2'
  }
}

export function defaultCarpetColor(preset: ShowPreset | undefined): string {
  return preset?.carpetColor ?? '#b7c4b0'
}

/** Formats sol Business France (largeur × profondeur en m). */
export const BF_FOOTPRINTS = [
  { label: '3 × 3 m', widthCm: 300, depthCm: 300, areaM2: 9 },
  { label: '6 × 3 m', widthCm: 600, depthCm: 300, areaM2: 18 },
  { label: '3 × 6 m', widthCm: 300, depthCm: 600, areaM2: 18 },
  { label: '9 × 3 m', widthCm: 900, depthCm: 300, areaM2: 27 },
  { label: '6 × 6 m', widthCm: 600, depthCm: 600, areaM2: 36 },
  { label: '9 × 6 m', widthCm: 900, depthCm: 600, areaM2: 54 },
  { label: '12 × 3 m', widthCm: 1200, depthCm: 300, areaM2: 36 },
  { label: '12 × 6 m', widthCm: 1200, depthCm: 600, areaM2: 72 },
] as const

export const DEFAULT_FOOTPRINT = BF_FOOTPRINTS[1] // 6 × 3 m

/**
 * Choisit un format BF proche de la surface demandée (pas un carré √m²).
 * À surface égale, préfère 6×3.
 */
export function footprintFromAreaM2(areaM2: number): {
  widthCm: number
  depthCm: number
} {
  const target = Math.max(areaM2, 1)
  let best: (typeof BF_FOOTPRINTS)[number] = DEFAULT_FOOTPRINT
  let bestScore = Number.POSITIVE_INFINITY
  for (const f of BF_FOOTPRINTS) {
    const areaDiff = Math.abs(f.areaM2 - target)
    // Tie-break : 6×3, puis formats plus « allée » (depth 300)
    const tie =
      f.widthCm === 600 && f.depthCm === 300
        ? -0.2
        : f.depthCm === 300
          ? -0.05
          : 0
    const score = areaDiff + tie
    if (score < bestScore) {
      bestScore = score
      best = f
    }
  }
  return { widthCm: best.widthCm, depthCm: best.depthCm }
}

export function matchBfFootprint(
  widthCm: number,
  depthCm: number,
): (typeof BF_FOOTPRINTS)[number] | null {
  return (
    BF_FOOTPRINTS.find(
      (f) =>
        Math.abs(f.widthCm - widthCm) < 1 &&
        Math.abs(f.depthCm - depthCm) < 1,
    ) ?? null
  )
}

/**
 * Empreinte libre (hors presets BF) : conserve le ratio L/P courant,
 * sinon carré √m² (ex. VIV Asia 16 m² → 400 × 400).
 */
export function footprintFromCustomAreaM2(
  areaM2: number,
  current?: { widthCm: number; depthCm: number },
): { widthCm: number; depthCm: number } {
  const target = Math.max(areaM2, 1)
  const areaCm2 = target * 10_000
  const w0 = current?.widthCm ?? 0
  const d0 = current?.depthCm ?? 0
  if (w0 >= 50 && d0 >= 50) {
    const aspect = w0 / d0
    const depthCm = Math.max(50, Math.round(Math.sqrt(areaCm2 / aspect)))
    const widthCm = Math.max(50, Math.round(depthCm * aspect))
    return { widthCm, depthCm }
  }
  const side = Math.max(50, Math.round(Math.sqrt(areaCm2)))
  return { widthCm: side, depthCm: side }
}

export function areaFromFootprint(widthCm: number, depthCm: number): number {
  return Math.round(((widthCm * depthCm) / 10_000) * 10) / 10
}

export function wallLength(wall: Wall): number {
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  return Math.hypot(x1 - x0, z1 - z0)
}

/**
 * Place un mur : face extérieure = bord du sol, axe décalé de thickness/2 vers l’intérieur.
 * Chevauchement au coin = uniquement vers l’intérieur du sol (pas de débord extérieur).
 * `length` = longueur de face visible (ex. 400 cm), pas l’axe géométrique prolongé.
 */
export function placeWallOnFootprint(
  side: OpenSide,
  footprint: { widthCm: number; depthCm: number },
  dims: { length: number; height: number; thickness: number; material: string },
  anchor: WallAnchor,
  options?: { forceFullSpan?: boolean },
): Wall {
  const halfW = footprint.widthCm / 2
  const halfD = footprint.depthCm / 2
  const { height, thickness, material } = dims

  if (side === 'back' || side === 'front') {
    const maxLen = footprint.widthCm
    const length = options?.forceFullSpan
      ? maxLen
      : Math.min(Math.max(dims.length, 10), maxLen)
    // Face extérieure au bord ; centre rentrant
    const z =
      side === 'back' ? halfD - thickness / 2 : -halfD + thickness / 2
    let x0: number
    let x1: number
    if (options?.forceFullSpan || length >= maxLen - 0.01) {
      x0 = -halfW
      x1 = halfW
    } else if (anchor === 'min') {
      // Coin gauche : face de −halfW vers +X (joint intérieur via inset des axes)
      x0 = -halfW
      x1 = -halfW + length
    } else {
      x1 = halfW
      x0 = halfW - length
    }
    return {
      id: `wall-${side}`,
      kind: 'back',
      side,
      start: [x0, z],
      end: [x1, z],
      height,
      thickness,
      material,
      printZones: [],
    }
  }

  const maxLen = footprint.depthCm
  const length = Math.min(Math.max(dims.length, 10), maxLen)
  const x = side === 'left' ? -halfW + thickness / 2 : halfW - thickness / 2
  let z0: number
  let z1: number
  if (length >= maxLen - 0.01) {
    z0 = -halfD
    z1 = halfD
  } else if (anchor === 'max') {
    z1 = halfD
    z0 = halfD - length
  } else {
    z0 = -halfD
    z1 = -halfD + length
  }
  return {
    id: `wall-${side}`,
    kind: 'side',
    side,
    start: [x, z0],
    end: [x, z1],
    height,
    thickness,
    material,
    printZones: [],
  }
}

function defaultBackHeight(preset: ShowPreset | undefined): number {
  return preset?.backWall.height ?? preset?.sideWall.height ?? 250
}

function defaultSideHeight(preset: ShowPreset | undefined): number {
  return preset?.sideWall.height ?? preset?.backWall.height ?? 250
}

function heightForSide(
  side: OpenSide,
  preset: ShowPreset | undefined,
): number {
  return side === 'back' || side === 'front'
    ? defaultBackHeight(preset)
    : defaultSideHeight(preset)
}

function defaultBackThickness(preset: ShowPreset | undefined): number {
  return preset?.backWall.thickness ?? 8
}

function defaultSideThickness(preset: ShowPreset | undefined): number {
  return preset?.sideWall.thickness ?? preset?.backWall.thickness ?? 8
}

function defaultSideLength(
  preset: ShowPreset | undefined,
  depthCm: number,
): number {
  if (preset?.sideWall.length != null) {
    return Math.min(preset.sideWall.length, depthCm)
  }
  const setback = preset?.sideWall.setbackFromAisle ?? 0
  return Math.max(10, depthCm - setback)
}

export function createStudioStand(params: {
  preset: ShowPreset
  areaM2?: number
  widthCm?: number
  depthCm?: number
  openCorner?: OpenCorner
  number?: string
  companyName?: string
}): Stand {
  const corner = params.openCorner ?? 'front-right'
  const footprint =
    params.widthCm != null && params.depthCm != null
      ? { widthCm: params.widthCm, depthCm: params.depthCm }
      : footprintFromAreaM2(params.areaM2 ?? DEFAULT_FOOTPRINT.areaM2)

  const material = params.preset.wallMaterial ?? 'rigidPanel'
  const backT = defaultBackThickness(params.preset)
  const sideT = defaultSideThickness(params.preset)
  const sideLen = defaultSideLength(params.preset, footprint.depthCm)
  const sides = wallsForOpenCorner(corner)

  const walls: Wall[] = sides.map((side) => {
    const isSpan = side === 'back' || side === 'front'
    return placeWallOnFootprint(
      side,
      footprint,
      {
        length: isSpan ? footprint.widthCm : sideLen,
        height: heightForSide(side, params.preset),
        thickness: isSpan ? backT : sideT,
        material,
      },
      anchorForWall(side, corner),
      // Fond / façade : toujours pleine largeur d’empreinte
      { forceFullSpan: isSpan },
    )
  })

  return {
    number: params.number ?? '0000',
    widthAxis: footprint.widthCm,
    depthAxis: footprint.depthCm,
    openSides: openSidesForCorner(corner),
    walls,
    placedItems: [],
    furniture: [],
    lights: [],
    company: { name: params.companyName ?? 'Studio' },
  }
}

export function refitWallsToFootprint(
  stand: Stand,
  widthCm: number,
  depthCm: number,
  corner: OpenCorner,
  preset?: ShowPreset,
): Stand {
  const footprint = { widthCm, depthCm }
  const prevWalls = stand.walls
  const walls = stand.walls.map((wall) => {
    if (!wall.side) return wall
    const isSpan = wall.side === 'back' || wall.side === 'front'
    const sideLen = isSpan
      ? widthCm
      : preset
        ? defaultSideLength(preset, depthCm)
        : Math.min(Math.max(10, wallLength(wall)), depthCm)
    return placeWallOnFootprint(
      wall.side,
      footprint,
      {
        length: sideLen,
        height: wall.height,
        thickness: wall.thickness,
        material: wall.material,
      },
      anchorForWall(wall.side, corner),
      { forceFullSpan: isSpan },
    )
  })
  const nextWalls = transferZonesBySide(walls, prevWalls, preset)
  const wallIds = new Set(nextWalls.map((w) => w.id))
  return {
    ...stand,
    widthAxis: widthCm,
    depthAxis: depthCm,
    openSides: openSidesForCorner(corner),
    walls: nextWalls,
    placedItems: (stand.placedItems ?? []).filter((it) =>
      wallIds.has(it.attachedToWallId),
    ),
  }
}

export function rebuildForOpenCorner(
  stand: Stand,
  corner: OpenCorner,
  preset: ShowPreset | undefined,
): Stand {
  const footprint = { widthCm: stand.widthAxis, depthCm: stand.depthAxis }
  const prevWalls = stand.walls
  const prevBySide = new Map(
    stand.walls.filter((w) => w.side).map((w) => [w.side!, w]),
  )
  const backT = defaultBackThickness(preset)
  const sideT = defaultSideThickness(preset)
  const sideLen = defaultSideLength(preset, footprint.depthCm)
  const material = preset?.wallMaterial ?? 'rigidPanel'

  const walls = wallsForOpenCorner(corner).map((side) => {
    const prev = prevBySide.get(side)
    const isSpan = side === 'back' || side === 'front'
    return placeWallOnFootprint(
      side,
      footprint,
      {
        length: isSpan ? footprint.widthCm : (prev ? defaultSideLength(preset, footprint.depthCm) : sideLen),
        height: prev?.height ?? heightForSide(side, preset),
        thickness: prev?.thickness ?? (isSpan ? backT : sideT),
        material: prev?.material ?? material,
      },
      anchorForWall(side, corner),
      { forceFullSpan: isSpan },
    )
  })

  const nextWalls = transferZonesBySide(walls, prevWalls, preset)
  const wallIds = new Set(nextWalls.map((w) => w.id))
  return {
    ...stand,
    openSides: openSidesForCorner(corner),
    walls: nextWalls,
    placedItems: (stand.placedItems ?? []).filter((it) =>
      wallIds.has(it.attachedToWallId),
    ),
  }
}

export function restoreWallOnSide(
  stand: Stand,
  side: OpenSide,
  preset: ShowPreset | undefined,
  corner: OpenCorner,
): Stand {
  if (stand.walls.some((w) => w.side === side)) return stand
  const footprint = { widthCm: stand.widthAxis, depthCm: stand.depthAxis }
  const isSpan = side === 'back' || side === 'front'
  const wall = placeWallOnFootprint(
    side,
    footprint,
    {
      length: isSpan
        ? footprint.widthCm
        : defaultSideLength(preset, footprint.depthCm),
      height: heightForSide(side, preset),
      thickness: isSpan
        ? defaultBackThickness(preset)
        : defaultSideThickness(preset),
      material: preset?.wallMaterial ?? 'rigidPanel',
    },
    anchorForWall(side, corner),
    { forceFullSpan: isSpan },
  )
  return {
    ...stand,
    openSides: stand.openSides.filter((s) => s !== side),
    walls: [...stand.walls, wall],
  }
}

/** Longueur de face visible (= géométrie, sans débord extérieur). */
export function wallDisplayLength(wall: Wall): number {
  return Math.max(1, Math.round(wallLength(wall) * 10) / 10)
}

/** Cote d’axe BF : ligne du plan (empreinte), indépendante de l’épaisseur. */
export function wallAxisLength(wall: Wall, stand: Stand): number {
  if (wall.side === 'back' || wall.side === 'front') return stand.widthAxis
  if (wall.side === 'left' || wall.side === 'right') return stand.depthAxis
  return wallDisplayLength(wall)
}

/** Cote nette = face visible. */
export function wallNetLength(wall: Wall): number {
  return wallDisplayLength(wall)
}
