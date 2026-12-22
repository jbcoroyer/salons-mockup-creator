import { useHallFloorPbrMaps } from './pbrTextures'

/**
 * Sol hall béton **mat** — albedo + roughness recadrée + normale.
 * Pas de MeshReflector. Unité : 1 = 1 cm.
 */
export function Ground() {
  const size = 5000
  const maps = useHallFloorPbrMaps(size)

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial
        map={maps.map}
        roughnessMap={maps.roughnessMap}
        normalMap={maps.normalMap}
        normalScale={maps.normalScale}
        color="#4a515a"
        roughness={1}
        metalness={0}
        envMapIntensity={0}
      />
    </mesh>
  )
}
