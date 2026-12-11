import type { Wall, WallMaterial } from '@/presets'
import { wallMaterialColor } from '@/lib/standGeometry'

type WallMeshProps = {
  wall: Wall
}

/** Cloison boîte centrée sur le segment start→end (plan XZ). */
export function WallMesh({ wall }: WallMeshProps) {
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const dx = x1 - x0
  const dz = z1 - z0
  const length = Math.hypot(dx, dz)
  if (length < 0.1) return null

  const midX = (x0 + x1) / 2
  const midZ = (z0 + z1) / 2
  const rotationY = Math.atan2(dx, dz)

  const color = wallMaterialColor(wall.material as WallMaterial)

  return (
    <mesh
      position={[midX, wall.height / 2, midZ]}
      rotation={[0, rotationY, 0]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[wall.thickness, wall.height, length]} />
      <meshStandardMaterial
        color={color}
        roughness={0.85}
        metalness={0.02}
      />
    </mesh>
  )
}
