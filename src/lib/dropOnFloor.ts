import * as THREE from 'three'

export type FloorDropHit = {
  x: number
  z: number
  y: number
}

const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

/**
 * Raycast HTML → plan sol y=0 (unités cm).
 */
export function hitFloorAtClient(
  clientX: number,
  clientY: number,
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
): FloorDropHit | null {
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null

  const ndc = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  )

  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(ndc, camera)
  const target = new THREE.Vector3()
  const hit = raycaster.ray.intersectPlane(FLOOR_PLANE, target)
  if (!hit) return null
  return { x: target.x, z: target.z, y: 0 }
}
