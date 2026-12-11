import { useCarpetPbrMaps } from './pbrTextures'

type CarpetProps = {
  width: number
  depth: number
  color: string
}

/** Moquette PBR (albedo + roughness + normal), teinte preset. */
export function Carpet({ width, depth, color }: CarpetProps) {
  const maps = useCarpetPbrMaps(width, depth)

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial
        map={maps.map}
        roughnessMap={maps.roughnessMap}
        normalMap={maps.normalMap}
        normalScale={maps.normalScale}
        color={color}
        roughness={0.88}
        metalness={0}
        envMapIntensity={0.22}
      />
    </mesh>
  )
}
