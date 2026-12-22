import { useLayoutEffect, useRef } from 'react'
import type { Mesh } from 'three'
import { ensureUv1, useCarpetPbrMaps } from './pbrTextures'

type CarpetProps = {
  width: number
  depth: number
  color: string
}

/** Moquette PBR (albedo + roughness + normal + AO), teinte preset. */
export function Carpet({ width, depth, color }: CarpetProps) {
  const maps = useCarpetPbrMaps(width, depth)
  const meshRef = useRef<Mesh>(null)

  useLayoutEffect(() => {
    const geo = meshRef.current?.geometry
    if (geo) ensureUv1(geo)
  }, [width, depth])

  return (
    <mesh
      ref={meshRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.2, 0]}
      receiveShadow
    >
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial
        map={maps.map}
        roughnessMap={maps.roughnessMap}
        normalMap={maps.normalMap}
        normalScale={maps.normalScale}
        aoMap={maps.aoMap}
        aoMapIntensity={0.55}
        color={color}
        roughness={1}
        metalness={0}
        envMapIntensity={0.04}
      />
    </mesh>
  )
}
