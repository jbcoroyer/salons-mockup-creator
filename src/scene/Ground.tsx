import { MeshReflectorMaterial } from '@react-three/drei'

/**
 * Sol de hall — micro-réflexions (MeshReflector low-res) pour garder ~60 fps.
 * Unité : 1 = 1 cm. La moquette reste un plan PBR mat au-dessus.
 */
export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[4000, 4000]} />
      <MeshReflectorMaterial
        mirror={0.22}
        blur={[280, 80]}
        resolution={256}
        mixBlur={0.85}
        mixStrength={0.28}
        mixContrast={0.95}
        roughness={0.88}
        metalness={0.06}
        depthScale={0.35}
        minDepthThreshold={0.35}
        maxDepthThreshold={1.25}
        depthToBlurRatioBias={0.2}
        color="#d0cac0"
        reflectorOffset={0.2}
      />
    </mesh>
  )
}
