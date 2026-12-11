import { hallFloorProps } from './pbrTextures'

/** Sol de hall mat (hors moquette). Unité : 1 = 1 cm. */
export function Ground() {
  const props = hallFloorProps()
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[4000, 4000]} />
      <meshStandardMaterial {...props} />
    </mesh>
  )
}
