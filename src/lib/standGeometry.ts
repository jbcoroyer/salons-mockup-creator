import type {
  OpenSide,
  ShowPreset,
  Stand,
  StandSize,
  StandType,
  Wall,
  WallMaterial,
} from '@/presets'

/** Empreintes axe typiques (cm) par surface Business France. */
export const STAND_SIZE_FOOTPRINTS: Record<
  StandSize,
  { widthAxis: number; depthAxis: number }
> = {
  9: { widthAxis: 300, depthAxis: 300 },
  18: { widthAxis: 600, depthAxis: 300 },
  27: { widthAxis: 900, depthAxis: 300 },
  36: { widthAxis: 600, depthAxis: 600 },
  54: { widthAxis: 900, depthAxis: 600 },
  72: { widthAxis: 1200, depthAxis: 600 },
}

export const STAND_TYPE_LABELS: Record<StandType, string> = {
  line: 'Ligne',
  corner: 'Angle',
  peninsula: 'Péninsule',
  island: 'Îlot',
}

/** Côtés ouverts selon le type d’implantation. */
export function openSidesForType(type: StandType): OpenSide[] {
  switch (type) {
    case 'line':
      return ['front']
    case 'corner':
      return ['front', 'right']
    case 'peninsula':
      return ['front', 'left', 'right']
    case 'island':
      return ['front', 'left', 'right', 'back']
  }
}

export function wallMaterialColor(material: WallMaterial | undefined): string {
  switch (material) {
    case 'whiteMelamine':
      return '#f5f5f2'
    case 'whiteMDF':
      return '#f0eeea'
    case 'lightWood':
      return '#d4c4a8'
    case 'rigidPanel':
      return '#f2f0eb'
    default:
      return '#f0ebe3'
  }
}

export function defaultCarpetColor(preset: ShowPreset): string {
  return preset.carpetColor ?? '#c8c2b6'
}

/**
 * Cotes nettes (intérieur) : axes = axes des cloisons ;
 * on retire la demi-épaisseur de chaque cloison présente.
 */
export function computeNetDimensions(
  widthAxis: number,
  depthAxis: number,
  walls: Wall[],
): { widthNet: number; depthNet: number } {
  const has = (side: OpenSide) => walls.some((w) => w.side === side)
  const thick = (side: OpenSide) =>
    walls.find((w) => w.side === side)?.thickness ?? 0

  const left = has('left') ? thick('left') / 2 : 0
  const right = has('right') ? thick('right') / 2 : 0
  const back = has('back') ? thick('back') / 2 : 0
  const front = has('front') ? thick('front') / 2 : 0

  return {
    widthNet: Math.max(0, widthAxis - left - right),
    depthNet: Math.max(0, depthAxis - back - front),
  }
}

function sideWallThickness(preset: ShowPreset): number | undefined {
  return preset.sideWall.thickness ?? preset.backWall.thickness
}

/**
 * Génère les cloisons depuis Stand (cotes axe + côtés ouverts) + ShowPreset.
 * Repère : centre du stand, X = largeur, Z = profondeur (fond = +Z, allée = −Z).
 */
export function generateWalls(
  preset: ShowPreset,
  widthAxis: number,
  depthAxis: number,
  openSides: OpenSide[],
): Wall[] {
  const open = new Set(openSides)
  const material = preset.wallMaterial ?? 'rigidPanel'
  const walls: Wall[] = []

  const halfW = widthAxis / 2
  const halfD = depthAxis / 2

  const backH = preset.backWall.height
  const backT = preset.backWall.thickness
  if (!open.has('back') && backH != null && backT != null) {
    walls.push({
      id: 'wall-back',
      kind: 'back',
      side: 'back',
      start: [-halfW, halfD],
      end: [halfW, halfD],
      height: backH,
      thickness: backT,
      material,
      printZones: [],
    })
  }

  if (!open.has('front') && backH != null && backT != null) {
    walls.push({
      id: 'wall-front',
      kind: 'back',
      side: 'front',
      start: [-halfW, -halfD],
      end: [halfW, -halfD],
      height: backH,
      thickness: backT,
      material,
      printZones: [],
    })
  }

  const sideH = preset.sideWall.height
  const sideT = sideWallThickness(preset)
  if (sideH != null && sideT != null) {
    const setback = preset.sideWall.setbackFromAisle ?? 0
    let sideLen = depthAxis - setback
    if (preset.sideWall.length != null) {
      sideLen = Math.min(sideLen, preset.sideWall.length)
    }
    sideLen = Math.max(0, sideLen)

    // Cloison depuis le fond vers l’allée, avec retrait éventuel
    const zBack = halfD
    const zFront = halfD - sideLen

    if (!open.has('left') && sideLen > 0) {
      walls.push({
        id: 'wall-left',
        kind: 'side',
        side: 'left',
        start: [-halfW, zFront],
        end: [-halfW, zBack],
        height: sideH,
        thickness: sideT,
        material,
        printZones: [],
      })
    }

    if (!open.has('right') && sideLen > 0) {
      walls.push({
        id: 'wall-right',
        kind: 'side',
        side: 'right',
        start: [halfW, zFront],
        end: [halfW, zBack],
        height: sideH,
        thickness: sideT,
        material,
        printZones: [],
      })
    }
  }

  return walls
}

export function createStand(params: {
  preset: ShowPreset
  size: StandSize
  type: StandType
  number?: string
  companyName?: string
  widthAxis?: number
  depthAxis?: number
}): Stand {
  const footprint = STAND_SIZE_FOOTPRINTS[params.size]
  const widthAxis = params.widthAxis ?? footprint.widthAxis
  const depthAxis = params.depthAxis ?? footprint.depthAxis
  const openSides = openSidesForType(params.type)
  const walls = generateWalls(params.preset, widthAxis, depthAxis, openSides)

  return {
    number: params.number ?? '0000',
    widthAxis,
    depthAxis,
    openSides,
    walls,
    company: { name: params.companyName ?? 'Exposant' },
  }
}

export function rebuildStandWalls(stand: Stand, preset: ShowPreset): Stand {
  return {
    ...stand,
    walls: generateWalls(
      preset,
      stand.widthAxis,
      stand.depthAxis,
      stand.openSides,
    ),
  }
}
