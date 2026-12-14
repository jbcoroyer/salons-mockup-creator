import { getCatalogElement, type CatalogElement } from '@/catalog/elements'
import { printableArea, wallLength } from '@/lib/printZones'
import type { PlacedItem, ShowPreset, Wall } from '@/presets'

/** Catalogue + overrides instance (taille / finition). */
export function resolvePlacedElement(
  item: PlacedItem,
): CatalogElement | undefined {
  const base = getCatalogElement(item.catalogId)
  if (!base) return undefined
  return {
    ...base,
    width: item.width ?? base.width,
    height: item.height ?? base.height,
    depth: item.depth ?? base.depth,
    finish: item.finish ?? base.finish,
  }
}

export const SNAP_GRID_CM = 5
/** Hauteur d’accroche courante (axe DA / milieu cadre). */
export const SNAP_EYE_AXIS_CM = 160
export const SNAP_THRESHOLD_CM = 2.5
/** Seuil alerte renfort structure. */
export const HEAVY_WEIGHT_KG = 20

/**
 * Aimante une coordonnée : grille 5 cm + guides (centre, bords, axe 160…).
 */
export function snapCoord(
  value: number,
  guides: number[] = [],
  grid = SNAP_GRID_CM,
  threshold = SNAP_THRESHOLD_CM,
): number {
  const gridSnap = Math.round(value / grid) * grid
  let best = gridSnap
  let bestDist = Math.abs(value - gridSnap)

  for (const g of guides) {
    const d = Math.abs(value - g)
    if (d <= threshold && d < bestDist) {
      best = g
      bestDist = d
    }
  }
  return best
}

/** Guides X (le long du mur) pour un item de largeur `w`. */
export function wallSnapGuidesX(
  wall: Wall,
  itemW: number,
  others: PlacedItem[],
): number[] {
  const len = wallLength(wall)
  const guides = [
    0,
    len / 2 - itemW / 2, // centre mur
    len - itemW,
  ]
  for (const z of wall.printZones) {
    guides.push(z.x, z.x + z.width - itemW, z.x + z.width / 2 - itemW / 2)
  }
  for (const o of others) {
    const cat = resolvePlacedElement(o)
    if (!cat) continue
    guides.push(
      o.x,
      o.x + cat.width - itemW,
      o.x + cat.width / 2 - itemW / 2,
    )
  }
  return guides
}

/** Guides Y (hauteur) — inclut axe 160 cm (centre item). */
export function wallSnapGuidesY(
  wall: Wall,
  itemH: number,
  others: PlacedItem[],
  preset?: ShowPreset,
): number[] {
  const area = printableArea(wall, preset)
  const guides = [
    area.y,
    area.y + area.height - itemH,
    area.y + area.height / 2 - itemH / 2,
    SNAP_EYE_AXIS_CM - itemH / 2, // axe 160 = centre
    0,
    wall.height - itemH,
  ]
  for (const z of wall.printZones) {
    guides.push(z.y, z.y + z.height - itemH, z.y + z.height / 2 - itemH / 2)
  }
  for (const o of others) {
    const cat = resolvePlacedElement(o)
    if (!cat) continue
    guides.push(
      o.y,
      o.y + cat.height - itemH,
      o.y + cat.height / 2 - itemH / 2,
    )
  }
  return guides
}

export function snapItemOnWall(
  wall: Wall,
  catalog: CatalogElement,
  x: number,
  y: number,
  others: PlacedItem[],
  preset?: ShowPreset,
): { x: number; y: number } {
  const gx = wallSnapGuidesX(wall, catalog.width, others)
  const gy = wallSnapGuidesY(wall, catalog.height, others, preset)
  return {
    x: snapCoord(x, gx),
    y: snapCoord(y, gy),
  }
}

/** Centre un item sur un hit face (x,y = coin bas-gauche). */
export function hitToItemOrigin(
  faceX: number,
  faceY: number,
  catalog: CatalogElement,
): { x: number; y: number } {
  return {
    x: faceX - catalog.width / 2,
    y: faceY - catalog.height / 2,
  }
}

/**
 * Clamp dans la bande imprimable (ou mur entier si pas de preset).
 */
export function clampItemToPrintable(
  wall: Wall,
  catalog: CatalogElement,
  x: number,
  y: number,
  preset?: ShowPreset,
): { x: number; y: number; clamped: boolean } {
  const area = printableArea(wall, preset)
  const maxX = Math.max(area.x, area.x + area.width - catalog.width)
  const maxY = Math.max(area.y, area.y + area.height - catalog.height)
  const nx = Math.min(Math.max(x, area.x), maxX)
  const ny = Math.min(Math.max(y, area.y), maxY)
  return {
    x: nx,
    y: ny,
    clamped: nx !== x || ny !== y,
  }
}

export type ItemAlert = {
  level: 'error' | 'warning' | 'info'
  code: string
  message: string
}

/** Alertes règlement / poids / débord. */
export function alertsForItem(
  item: PlacedItem,
  wall: Wall | undefined,
  catalog: CatalogElement | undefined,
  preset: ShowPreset | undefined,
): ItemAlert[] {
  const alerts: ItemAlert[] = []
  if (!catalog) {
    alerts.push({
      level: 'error',
      code: 'unknown',
      message: 'Élément catalogue introuvable',
    })
    return alerts
  }

  if (
    catalog.forbiddenTag &&
    preset?.forbiddenItems.includes(catalog.forbiddenTag)
  ) {
    alerts.push({
      level: 'error',
      code: 'forbidden',
      message: `Interdit sur ce salon (${catalog.forbiddenTag})`,
    })
  }

  if (catalog.weightKg > HEAVY_WEIGHT_KG) {
    alerts.push({
      level: 'info',
      code: 'heavy',
      message: `Poids ${catalog.weightKg} kg — prévoir renfort de structure`,
    })
  }

  if (!wall) {
    alerts.push({
      level: 'warning',
      code: 'orphan',
      message: 'Mur d’accroche introuvable',
    })
    return alerts
  }

  const area = printableArea(wall, preset)
  const outside =
    item.x < area.x - 0.01 ||
    item.y < area.y - 0.01 ||
    item.x + catalog.width > area.x + area.width + 0.01 ||
    item.y + catalog.height > area.y + area.height + 0.01
  if (outside) {
    alerts.push({
      level: 'warning',
      code: 'out-of-band',
      message: 'Hors bande imprimable / hors mur utile',
    })
  }

  return alerts
}

export function createPlacedItem(
  catalog: CatalogElement,
  wallId: string,
  x: number,
  y: number,
): PlacedItem {
  return {
    id: `item-${crypto.randomUUID().slice(0, 8)}`,
    catalogId: catalog.id,
    attachedToWallId: wallId,
    x,
    y,
    rotation: 0,
    width: catalog.width,
    height: catalog.height,
    depth: catalog.depth,
    finish: catalog.finish,
    fit: catalog.defaultFit,
    offset: [0, 0],
    scale: 1,
    locked: false,
    hidden: false,
  }
}
