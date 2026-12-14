import { MeshReflectorMaterial } from '@react-three/drei'

/**
 * Sol hall poli — reflets nets type refs salon (rés raisonnable FPS).
 * Unité : 1 = 1 cm. Moquette matte au-dessus.
 */
export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[5000, 5000]} />
      <MeshReflectorMaterial
        mirror={0.55}
        blur={[120, 40]}
        resolution={384}
        mixBlur={0.55}
        mixStrength={0.72}
        mixContrast={1.05}
        roughness={0.28}
        metalness={0.35}
        depthScale={0.55}
        minDepthThreshold={0.3}
        maxDepthThreshold={1.35}
        depthToBlurRatioBias={0.15}
        color="#2a3038"
        reflectorOffset={0.15}
      />
    </mesh>
  )
}
