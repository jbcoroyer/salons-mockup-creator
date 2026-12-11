import type {
  OpenSide,
  ShowPreset,
  Stand,
  Wall,
  WallMaterial,
} from '@/presets'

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

/** Murs présents selon le coin ouvert. */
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
 * Extrémité ancrée (jointure) pour qu’un mur reste collé au coin fermé.
 * - back/front : 'min' = gauche (−X), 'max' = droite (+X)
 * - left/right : 'min' = avant (−Z), 'max' = arrière (+Z)
 */
export type WallAnchor = 'min' | 'max'

export function anchorForWall(
  side: OpenSide,
  corner: OpenCorner,
): WallAnchor {
  switch (corner) {
    case 'front-right':
      // Jointure arrière-gauche
      if (side === 'back') return 'min'
      if (side === 'left') return 'max'
      break
    case 'front-left':
      // Jointure arrière-droite
      if (side === 'back') return 'max'
      if (side === 'right') return 'max'
      break
    case 'back-right':
      // Jointure avant-gauche
      if (side === 'front') return 'min'
      if (side === 'left') return 'min'
      break
    case 'back-left':
      // Jointure avant-droite
      if (side === 'front') return 'max'
      if (side === 'right') return 'min'
      break
    case 'none':
      // U : fond de bord à bord ; côtés ancrés à l’arrière
      if (side === 'back') return 'min'
      if (side === 'left' || side === 'right') return 'max'
      if (side === 'front') return 'min'
      break
  }
  return 'min'
}

export function wallMaterialColor(material: WallMaterial | undefined): string {
  switch (material) {
    case 'whiteMelamine':
      return '#f7f5f0'
    case 'whiteMDF':
      return '#f3f0ea'
    case 'lightWood':
      return '#dcc9a8'
    case 'rigidPanel':
      return '#f5f2ec'
    default:
      return '#f3efe8'
  }
}

export function defaultCarpetColor(preset: ShowPreset | undefined): string {
  return preset?.carpetColor ?? '#b7c4b0'
}

export function footprintFromAreaM2(areaM2: number): {
  widthCm: number
  depthCm: number
} {
  const side = Math.sqrt(Math.max(areaM2, 0.5)) * 100
  const rounded = Math.round(side)
  return { widthCm: rounded, depthCm: rounded }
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
 * Place un mur sur le bord du sol, ancré à une extrémité (coin).
 * La longueur pousse depuis ce coin — les murs joints restent collés.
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
    const z = side === 'back' ? halfD : -halfD
    let x0: number
    let x1: number
    if (anchor === 'min') {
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
  const x = side === 'left' ? -halfW : halfW
  let z0: number
  let z1: number
  if (anchor === 'max') {
    // Ancré à l’arrière → pousse vers l’avant
    z1 = halfD
    z0 = halfD - length
  } else {
    // Ancré à l’avant → pousse vers l’arrière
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

function defaultWallHeight(preset: ShowPreset | undefined): number {
  return preset?.backWall.height ?? preset?.sideWall.height ?? 250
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
      : footprintFromAreaM2(params.areaM2 ?? 16)

  const material = params.preset.wallMaterial ?? 'rigidPanel'
  const height = defaultWallHeight(params.preset)
  const backT = defaultBackThickness(params.preset)
  const sideT = defaultSideThickness(params.preset)
  const sideLen = defaultSideLength(params.preset, footprint.depthCm)
  const sides = wallsForOpenCorner(corner)
  const forceFullBack = corner === 'none'

  const walls: Wall[] = sides.map((side) => {
    const isSpan = side === 'back' || side === 'front'
    const length = isSpan
      ? footprint.widthCm
      : sideLen
    const thickness = isSpan ? backT : sideT
    return placeWallOnFootprint(
      side,
      footprint,
      { length, height, thickness, material },
      anchorForWall(side, corner),
      { forceFullSpan: forceFullBack && isSpan },
    )
  })

  return {
    number: params.number ?? '0000',
    widthAxis: footprint.widthCm,
    depthAxis: footprint.depthCm,
    openSides: openSidesForCorner(corner),
    walls,
    company: { name: params.companyName ?? 'Studio' },
  }
}

/** Repositionne les murs sur une nouvelle empreinte en gardant longueurs + ancrages. */
export function refitWallsToFootprint(
  stand: Stand,
  widthCm: number,
  depthCm: number,
  corner: OpenCorner,
): Stand {
  const footprint = { widthCm, depthCm }
  const forceFullBack = corner === 'none'
  const walls = stand.walls.map((wall) => {
    if (!wall.side) return wall
    const isSpan = wall.side === 'back' || wall.side === 'front'
    return placeWallOnFootprint(
      wall.side,
      footprint,
      {
        length: forceFullBack && isSpan ? widthCm : wallLength(wall),
        height: wall.height,
        thickness: wall.thickness,
        material: wall.material,
      },
      anchorForWall(wall.side, corner),
      { forceFullSpan: forceFullBack && isSpan },
    )
  })
  return {
    ...stand,
    widthAxis: widthCm,
    depthAxis: depthCm,
    openSides: openSidesForCorner(corner),
    walls,
  }
}

/** Reconstruit le jeu de murs pour un nouveau coin ouvert (garde H/ép. si possible). */
export function rebuildForOpenCorner(
  stand: Stand,
  corner: OpenCorner,
  preset: ShowPreset | undefined,
): Stand {
  const footprint = { widthCm: stand.widthAxis, depthCm: stand.depthAxis }
  const prevBySide = new Map(
    stand.walls.filter((w) => w.side).map((w) => [w.side!, w]),
  )
  const height = defaultWallHeight(preset)
  const backT = defaultBackThickness(preset)
  const sideT = defaultSideThickness(preset)
  const sideLen = defaultSideLength(preset, footprint.depthCm)
  const material = preset?.wallMaterial ?? 'rigidPanel'
  const forceFullBack = corner === 'none'

  const walls = wallsForOpenCorner(corner).map((side) => {
    const prev = prevBySide.get(side)
    const isSpan = side === 'back' || side === 'front'
    return placeWallOnFootprint(
      side,
      footprint,
      {
        length: isSpan
          ? footprint.widthCm
          : (prev ? wallLength(prev) : sideLen),
        height: prev?.height ?? height,
        thickness: prev?.thickness ?? (isSpan ? backT : sideT),
        material: prev?.material ?? material,
      },
      anchorForWall(side, corner),
      { forceFullSpan: forceFullBack && isSpan },
    )
  })

  return {
    ...stand,
    openSides: openSidesForCorner(corner),
    walls,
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
      height: defaultWallHeight(preset),
      thickness: isSpan
        ? defaultBackThickness(preset)
        : defaultSideThickness(preset),
      material: preset?.wallMaterial ?? 'rigidPanel',
    },
    anchorForWall(side, corner),
  )
  return {
    ...stand,
    openSides: stand.openSides.filter((s) => s !== side),
    walls: [...stand.walls, wall],
  }
}
