import type { CatalogFurniture } from '@/catalog/furniture'
import type { PlacedFurniture } from '@/presets'

export const FURNITURE_SNAP_CM = 5

/** Snap grille 5 cm. */
export function snapFurnitureCoord(v: number, step = FURNITURE_SNAP_CM): number {
  return Math.round(v / step) * step
}

export function snapFurniturePose(
  x: number,
  z: number,
  rotationY = 0,
): { x: number; z: number; rotationY: number } {
  const rot = ((Math.round(rotationY / 90) % 4) + 4) % 4
  return {
    x: snapFurnitureCoord(x),
    z: snapFurnitureCoord(z),
    rotationY: rot * 90,
  }
}

export function furnitureFootprint(
  catalog: CatalogFurniture,
  item?: Pick<PlacedFurniture, 'width' | 'depth' | 'rotationY'>,
): { w: number; d: number } {
  const w = item?.width ?? catalog.width
  const d = item?.depth ?? catalog.depth
  const rot = ((item?.rotationY ?? 0) / 90) % 2 !== 0
  return rot ? { w: d, d: w } : { w, d }
}

/** AABB sol (cm), centre en (x,z). */
export function furnitureAabb(
  x: number,
  z: number,
  catalog: CatalogFurniture,
  item?: Pick<PlacedFurniture, 'width' | 'depth' | 'rotationY'>,
) {
  const { w, d } = furnitureFootprint(catalog, item)
  return {
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    w,
    d,
  }
}

export function aabbOverlap(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
  margin = 2,
): boolean {
  return !(
    a.maxX + margin < b.minX ||
    a.minX - margin > b.maxX ||
    a.maxZ + margin < b.minZ ||
    a.minZ - margin > b.maxZ
  )
}

/** Garde l’empreinte dans le rectangle stand (axes). */
export function clampFurnitureToStand(
  x: number,
  z: number,
  widthAxis: number,
  depthAxis: number,
  catalog: CatalogFurniture,
  item?: Pick<PlacedFurniture, 'width' | 'depth' | 'rotationY'>,
): { x: number; z: number } {
  const { w, d } = furnitureFootprint(catalog, item)
  const halfW = widthAxis / 2
  const halfD = depthAxis / 2
  return {
    x: Math.min(Math.max(x, -halfW + w / 2), halfW - w / 2),
    z: Math.min(Math.max(z, -halfD + d / 2), halfD - d / 2),
  }
}

export function softCollisionWarning(
  x: number,
  z: number,
  catalog: CatalogFurniture,
  others: PlacedFurniture[],
  resolve: (id: string) => CatalogFurniture | undefined,
  selfId?: string,
): string | null {
  const self = furnitureAabb(x, z, catalog)
  for (const o of others) {
    if (selfId && o.id === selfId) continue
    const cat = resolve(o.catalogId)
    if (!cat) continue
    const box = furnitureAabb(o.x, o.z, cat, o)
    if (aabbOverlap(self, box)) {
      return `Chevauchement avec « ${cat.label} »`
    }
  }
  return null
}

export function createPlacedFurniture(
  catalog: CatalogFurniture,
  x: number,
  z: number,
  rotationY = 0,
): PlacedFurniture {
  const pose = snapFurniturePose(x, z, rotationY)
  return {
    id: `furn-${crypto.randomUUID().slice(0, 8)}`,
    catalogId: catalog.id,
    x: pose.x,
    z: pose.z,
    rotationY: pose.rotationY,
    width: catalog.width,
    depth: catalog.depth,
    height: catalog.height,
    finish: catalog.finish,
    locked: false,
    hidden: false,
  }
}
