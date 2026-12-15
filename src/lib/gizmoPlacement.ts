/**
 * Conversion positions gizmo ↔ coords store (cm).
 * Mur : espace local du groupe mur (Y = hauteur, Z = long du mur).
 * Sol : monde X/Z (Y sol = 0).
 */

/** Position locale du mesh cadre sur le mur → coords store (x le long, y depuis sol). */
export function wallItemStoreFromLocal(
  localY: number,
  localZ: number,
  wallHeight: number,
  wallLen: number,
  catalogWidth: number,
  catalogHeight: number,
): { x: number; y: number } {
  return {
    x: localZ + wallLen / 2 - catalogWidth / 2,
    y: localY + wallHeight / 2 - catalogHeight / 2,
  }
}

/** Coords store cadre → position locale dans le groupe mur. */
export function wallItemLocalFromStore(
  itemX: number,
  itemY: number,
  wallHeight: number,
  wallLen: number,
  catalogWidth: number,
  catalogHeight: number,
  faceX: number,
): { x: number; y: number; z: number } {
  return {
    x: faceX,
    y: -wallHeight / 2 + itemY + catalogHeight / 2,
    z: -wallLen / 2 + itemX + catalogWidth / 2,
  }
}

/** Offset face allée (profondeur fixe d’accroche). */
export function wallItemFaceX(
  aisleSign: number,
  wallThickness: number,
  catalogDepth: number,
  gap = 0.4,
): number {
  return aisleSign * (wallThickness / 2 + catalogDepth / 2 + gap)
}

/** Position monde mobilier après gizmo → store (sol Y forcé à 0). */
export function furnitureStoreFromWorld(
  worldX: number,
  worldZ: number,
): { x: number; z: number } {
  return { x: worldX, z: worldZ }
}
