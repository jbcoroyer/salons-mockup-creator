/** Sol de hall clair (hors moquette stand). Unité : 1 = 1 cm. */
export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[4000, 4000]} />
      <meshStandardMaterial color="#ddd6cb" roughness={0.98} metalness={0} />
    </mesh>
  )
}
