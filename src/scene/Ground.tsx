import { useHallFloorPbrMaps } from './pbrTextures'

/**
 * Sol hall béton **mat** (salon) — albedo + normale soft, roughness forcée haute.
 * Pas de MeshReflector / pas d’env specular. Unité : 1 = 1 cm.
 */
export function Ground() {
  const size = 5000
  const maps = useHallFloorPbrMaps(size)

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial
        map={maps.map}
        normalMap={maps.normalMap}
        normalScale={maps.normalScale}
        // Pas de roughnessMap : évite les zones « polies » de la texture
        color="#555c64"
        roughness={0.97}
        metalness={0}
        envMapIntensity={0}
      />
    </mesh>
  )
}
