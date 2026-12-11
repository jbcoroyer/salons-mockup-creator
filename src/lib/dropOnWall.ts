import * as THREE from 'three'
import { getWallFromMesh, getWallMeshes } from './wallHitRegistry'

export type CanvasDropHit = {
  wallId: string
  localY: number
  localZ: number
}

/**
 * Raycast depuis un point client (drag & drop HTML) vers les murs enregistrés.
 */
export function hitWallAtClient(
  clientX: number,
  clientY: number,
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
): CanvasDropHit | null {
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null

  const ndc = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  )

  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(ndc, camera)
  const meshes = getWallMeshes()
  if (meshes.length === 0) return null

  const hits = raycaster.intersectObjects(meshes, false)
  const hit = hits[0]
  if (!hit) return null

  const wallId = getWallFromMesh(hit.object)
  if (!wallId) return null

  // Point en local du groupe mur (parent du mesh = group orienté)
  const parent = hit.object.parent
  const local = new THREE.Vector3()
  if (parent) {
    local.copy(hit.point)
    parent.worldToLocal(local)
  } else {
    local.copy(hit.point)
  }

  return { wallId, localY: local.y, localZ: local.z }
}
