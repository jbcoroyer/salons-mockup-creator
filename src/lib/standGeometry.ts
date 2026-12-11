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

/** Surface m² → empreinte carrée en cm (sol). */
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

/** Recentre le segment sur le même milieu, même direction. */
export function withWallLength(wall: Wall, lengthCm: number): Wall {
  const len = Math.max(10, lengthCm)
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const dx = x1 - x0
  const dz = z1 - z0
  const cur = Math.hypot(dx, dz) || 1
  const ux = dx / cur
  const uz = dz / cur
  const midX = (x0 + x1) / 2
  const midZ = (z0 + z1) / 2
  const half = len / 2
  return {
    ...wall,
    start: [midX - ux * half, midZ - uz * half],
    end: [midX + ux * half, midZ + uz * half],
  }
}

/**
 * Place un mur sur le bord du sol (empreinte fixe).
 * Longueur libre ≤ côté du sol.
 */
export function placeWallOnFootprint(
  side: OpenSide,
  footprint: { widthCm: number; depthCm: number },
  dims: { length: number; height: number; thickness: number; material: string },
): Wall {
  const halfW = footprint.widthCm / 2
  const halfD = footprint.depthCm / 2
  const { height, thickness, material } = dims

  if (side === 'back' || side === 'front') {
    const maxLen = footprint.widthCm
    const length = Math.min(Math.max(dims.length, 10), maxLen)
    const z = side === 'back' ? halfD : -halfD
    const halfL = length / 2
    return {
      id: `wall-${side}`,
      kind: side === 'back' || side === 'front' ? 'back' : 'side',
      side,
      start: [-halfL, z],
      end: [halfL, z],
      height,
      thickness,
      material,
      printZones: [],
    }
  }

  const maxLen = footprint.depthCm
  const length = Math.min(Math.max(dims.length, 10), maxLen)
  const x = side === 'left' ? -halfW : halfW
  // Ancré vers le fond (comme un angle de stand)
  const zBack = halfD
  const zFront = halfD - length
  return {
    id: `wall-${side}`,
    kind: 'side',
    side,
    start: [x, zFront],
    end: [x, zBack],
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
  if (preset?.sideWall.length != null) return preset.sideWall.length
  const setback = preset?.sideWall.setbackFromAisle ?? 0
  return Math.max(10, depthCm - setback)
}

/**
 * Studio : sol fixe + 3 murs (fond, gauche, droite), façade ouverte.
 * Mode angle : retire le mur droit → L ouvert.
 */
export function createStudioStand(params: {
  preset: ShowPreset
  areaM2?: number
  widthCm?: number
  depthCm?: number
  openCorner?: boolean
  number?: string
  companyName?: string
}): Stand {
  const footprint =
    params.widthCm != null && params.depthCm != null
      ? { widthCm: params.widthCm, depthCm: params.depthCm }
      : footprintFromAreaM2(params.areaM2 ?? 16)

  const material = params.preset.wallMaterial ?? 'rigidPanel'
  const height = defaultWallHeight(params.preset)
  const backT = defaultBackThickness(params.preset)
  const sideT = defaultSideThickness(params.preset)
  const sideLen = defaultSideLength(params.preset, footprint.depthCm)

  const walls: Wall[] = [
    placeWallOnFootprint('back', footprint, {
      length: footprint.widthCm,
      height,
      thickness: backT,
      material,
    }),
    placeWallOnFootprint('left', footprint, {
      length: sideLen,
      height,
      thickness: sideT,
      material,
    }),
  ]

  const openSides: OpenSide[] = ['front']

  if (params.openCorner) {
    openSides.push('right')
  } else {
    walls.push(
      placeWallOnFootprint('right', footprint, {
        length: sideLen,
        height,
        thickness: sideT,
        material,
      }),
    )
  }

  return {
    number: params.number ?? '0000',
    widthAxis: footprint.widthCm,
    depthAxis: footprint.depthCm,
    openSides,
    walls,
    company: { name: params.companyName ?? 'Studio' },
  }
}

/** Repositionne les murs existants sur la nouvelle empreinte (garde L/H/ép.). */
export function refitWallsToFootprint(
  stand: Stand,
  widthCm: number,
  depthCm: number,
): Stand {
  const footprint = { widthCm, depthCm }
  const walls = stand.walls.map((wall) => {
    if (!wall.side) return wall
    return placeWallOnFootprint(wall.side, footprint, {
      length: wallLength(wall),
      height: wall.height,
      thickness: wall.thickness,
      material: wall.material,
    })
  })
  return {
    ...stand,
    widthAxis: widthCm,
    depthAxis: depthCm,
    walls,
  }
}

export function restoreWallOnSide(
  stand: Stand,
  side: OpenSide,
  preset: ShowPreset | undefined,
): Stand {
  if (stand.walls.some((w) => w.side === side)) return stand
  const footprint = { widthCm: stand.widthAxis, depthCm: stand.depthAxis }
  const height = defaultWallHeight(preset)
  const thickness =
    side === 'back' || side === 'front'
      ? defaultBackThickness(preset)
      : defaultSideThickness(preset)
  const length =
    side === 'back' || side === 'front'
      ? footprint.widthCm
      : defaultSideLength(preset, footprint.depthCm)
  const wall = placeWallOnFootprint(side, footprint, {
    length,
    height,
    thickness,
    material: preset?.wallMaterial ?? 'rigidPanel',
  })
  return {
    ...stand,
    openSides: stand.openSides.filter((s) => s !== side),
    walls: [...stand.walls, wall],
  }
}
