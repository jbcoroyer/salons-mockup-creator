/** Sol à y = 0. Unité : 1 = 1 cm. */
export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[2000, 2000]} />
      <meshStandardMaterial color="#1a1f28" roughness={0.95} metalness={0} />
    </mesh>
  )
}
