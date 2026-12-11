import type { Mesh } from 'three'
import type { Wall } from '@/presets'

export type WallHitUserData = {
  wallId: string
  kind: 'wall-face'
}

const meshes = new Map<string, Mesh>()

export function registerWallMesh(wallId: string, mesh: Mesh | null) {
  if (!mesh) {
    meshes.delete(wallId)
    return
  }
  mesh.userData = {
    ...(mesh.userData ?? {}),
    wallId,
    kind: 'wall-face',
  } satisfies WallHitUserData
  meshes.set(wallId, mesh)
}

export function getWallMeshes(): Mesh[] {
  return [...meshes.values()]
}

export function getWallFromMesh(obj: { userData?: Record<string, unknown> }): string | null {
  const id = obj.userData?.wallId
  return typeof id === 'string' ? id : null
}

export type DropHit = {
  wallId: string
  /** Coordonnées locales du mur (groupe WallMesh). */
  localY: number
  localZ: number
  wall: Wall
}
