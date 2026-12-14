import { MeshReflectorMaterial } from '@react-three/drei'

/**
 * Sol de hall — réflecteur subtil cool-neutral (low-res = FPS).
 * Unité : 1 = 1 cm.
 */
export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[4000, 4000]} />
      <MeshReflectorMaterial
        mirror={0.12}
        blur={[320, 100]}
        resolution={192}
        mixBlur={0.95}
        mixStrength={0.14}
        mixContrast={0.9}
        roughness={0.92}
        metalness={0.04}
        depthScale={0.25}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.2}
        depthToBlurRatioBias={0.2}
        color="#c8ced6"
        reflectorOffset={0.2}
      />
    </mesh>
  )
}
