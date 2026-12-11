type CarpetProps = {
  width: number
  depth: number
  color: string
}

/** Moquette au sol aux cotes axe du stand (légèrement sous y=0+). */
export function Carpet({ width, depth, color }: CarpetProps) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial
        color={color}
        roughness={0.95}
        metalness={0}
      />
    </mesh>
  )
}
