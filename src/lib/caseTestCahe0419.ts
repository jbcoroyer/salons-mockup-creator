/**
 * Cas test CAHE 2026 — IDENA 0419-1 (PROMPT_MASTER étape 9).
 * ~18 m² coin, bois clair, Choose France ; panneaux 100×150 + 2× 230×150 ;
 * TV, comptoir, table + chaises.
 *
 * Hauteurs / épaisseurs BF CAHE restent non figées → bandeau « cotes à confirmer ».
 */
import { getCatalogElement } from '@/catalog/elements'
import { getCatalogFurniture } from '@/catalog/furniture'
import { cahe2026, type PlacedFurniture, type PlacedItem, type Stand } from '@/presets'
import type { CameraMode } from '@/lib/projectTypes'
import {
  createStudioStand,
  type OpenCorner,
} from '@/lib/standGeometry'
import { presetNeedsCotesConfirmation } from '@/lib/presetCotes'

export const CAHE_CASE = {
  standNumber: '0419-1',
  companyName: 'IDENA',
  projectName: 'CAHE 0419-1 — IDENA',
  presetId: cahe2026.id,
  areaM2: 18,
  /** Empreinte BF 6×3 m (surface 18 m² — à confirmer métier). */
  widthCm: 600,
  depthCm: 300,
  openCorner: 'front-right' as OpenCorner,
  cameraMode: 'aisle' as CameraMode,
} as const

export type Cahe0419EditorSeed = {
  projectName: string
  selectedPresetId: string
  areaM2: number
  openCorner: OpenCorner
  stand: Stand
  cameraMode: CameraMode
  showUpperStructure: boolean
  showBleedOverlay: boolean
}

function requireElement(id: string) {
  const el = getCatalogElement(id)
  if (!el) throw new Error(`Cas CAHE : élément catalogue manquant « ${id} »`)
  return el
}

function requireFurniture(id: string) {
  const f = getCatalogFurniture(id)
  if (!f) throw new Error(`Cas CAHE : mobilier catalogue manquant « ${id} »`)
  return f
}

function item(
  id: string,
  catalogId: string,
  wallId: string,
  x: number,
  y: number,
): PlacedItem {
  const cat = requireElement(catalogId)
  return {
    id,
    catalogId,
    attachedToWallId: wallId,
    x,
    y,
    rotation: 0,
    width: cat.width,
    height: cat.height,
    depth: cat.depth,
    finish: cat.finish,
    fit: cat.defaultFit,
    offset: [0, 0],
    scale: 1,
    locked: false,
    hidden: false,
  }
}

function furn(
  id: string,
  catalogId: string,
  x: number,
  z: number,
  rotationY = 0,
): PlacedFurniture {
  const cat = requireFurniture(catalogId)
  return {
    id,
    catalogId,
    x,
    z,
    rotationY,
    width: cat.width,
    depth: cat.depth,
    height: cat.height,
    finish: cat.finish,
    locked: false,
    hidden: false,
  }
}

/**
 * Construit le stand modèle (murs CAHE + panneaux + TV + mobilier).
 * IDs stables pour tests / snapshots.
 */
export function buildCahe0419Stand(): Stand {
  const stand = createStudioStand({
    preset: cahe2026,
    widthCm: CAHE_CASE.widthCm,
    depthCm: CAHE_CASE.depthCm,
    openCorner: CAHE_CASE.openCorner,
    number: CAHE_CASE.standNumber,
    companyName: CAHE_CASE.companyName,
  })

  const back = stand.walls.find((w) => w.side === 'back')
  const left = stand.walls.find((w) => w.side === 'left')
  if (!back || !left) {
    throw new Error('Cas CAHE : murs fond / gauche attendus (coin avant-droite)')
  }

  /** Panneaux brief : 2× 230×150 + 1× 100×150 sur le fond. */
  const panelY = 50
  const placedItems: PlacedItem[] = [
    item('cahe-panel-230a', 'frame-230x150', back.id, 15, panelY),
    item('cahe-panel-230b', 'frame-230x150', back.id, 255, panelY),
    item('cahe-panel-100', 'frame-100x150', back.id, 495, panelY),
    /** TV sur cloison de séparation. */
    item('cahe-tv-42', 'screen-42', left.id, 100, 120),
  ]

  const furniture: PlacedFurniture[] = [
    furn('cahe-counter', 'counter-vitrine-led', -180, -40, 90),
    furn('cahe-table', 'table-round-80', 40, 20, 0),
    furn('cahe-chair-1', 'chair-white', 5, 55, 200),
    furn('cahe-chair-2', 'chair-white', 75, 55, 160),
    furn('cahe-chair-3', 'chair-white', 40, -25, 20),
    furn('cahe-bin', 'waste-bin', 220, 90, 0),
  ]

  return {
    ...stand,
    placedItems,
    furniture,
    lights: [],
  }
}

export function buildCahe0419EditorSeed(): Cahe0419EditorSeed {
  return {
    projectName: CAHE_CASE.projectName,
    selectedPresetId: CAHE_CASE.presetId,
    areaM2: CAHE_CASE.areaM2,
    openCorner: CAHE_CASE.openCorner,
    stand: buildCahe0419Stand(),
    cameraMode: CAHE_CASE.cameraMode,
    showUpperStructure: true,
    showBleedOverlay: false,
  }
}

/** Invariants métier du cas (sans inventer de cotes mur CAHE). */
export function assertCahe0419Invariants(stand: Stand = buildCahe0419Stand()) {
  if (!presetNeedsCotesConfirmation(cahe2026)) {
    throw new Error('CAHE doit rester « cotes à confirmer » (hauteurs non figées)')
  }
  if (stand.number !== CAHE_CASE.standNumber) {
    throw new Error(`Numéro stand attendu ${CAHE_CASE.standNumber}`)
  }
  if (stand.company.name !== CAHE_CASE.companyName) {
    throw new Error('Raison sociale IDENA attendue')
  }
  const panels230 = (stand.placedItems ?? []).filter(
    (i) => i.catalogId === 'frame-230x150',
  )
  const panels100 = (stand.placedItems ?? []).filter(
    (i) => i.catalogId === 'frame-100x150',
  )
  const tvs = (stand.placedItems ?? []).filter((i) =>
    i.catalogId.startsWith('screen-'),
  )
  if (panels230.length !== 2 || panels100.length !== 1) {
    throw new Error('Panneaux attendus : 2× 230×150 + 1× 100×150')
  }
  if (tvs.length < 1) {
    throw new Error('Au moins un écran (TV) attendu')
  }
  const furnIds = new Set((stand.furniture ?? []).map((f) => f.catalogId))
  for (const id of ['counter-vitrine-led', 'table-round-80', 'chair-white']) {
    if (!furnIds.has(id)) throw new Error(`Mobilier manquant : ${id}`)
  }
  return true
}
