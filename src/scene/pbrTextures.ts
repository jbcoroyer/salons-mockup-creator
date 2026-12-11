import { useLayoutEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three'

const WALL = [
  '/textures/wall/Color.jpg',
  '/textures/wall/Roughness.jpg',
  '/textures/wall/Normal.jpg',
] as const

const CARPET = [
  '/textures/carpet/Color.jpg',
  '/textures/carpet/Roughness.jpg',
  '/textures/carpet/Normal.jpg',
] as const

function configureMaps(
  color: Texture,
  roughness: Texture,
  normal: Texture,
  repeatU: number,
  repeatV: number,
) {
  color.colorSpace = SRGBColorSpace
  roughness.colorSpace = NoColorSpace
  normal.colorSpace = NoColorSpace

  for (const t of [color, roughness, normal]) {
    t.wrapS = RepeatWrapping
    t.wrapT = RepeatWrapping
    t.repeat.set(repeatU, repeatV)
    t.anisotropy = 4
    t.minFilter = LinearMipmapLinearFilter
    t.magFilter = LinearFilter
    t.needsUpdate = true
  }
}

/** Clone les 3 maps pour un tiling local sans polluer le cache drei. */
function cloneTrio(
  color: Texture,
  roughness: Texture,
  normal: Texture,
  repeatU: number,
  repeatV: number,
) {
  const c = color.clone()
  const r = roughness.clone()
  const n = normal.clone()
  c.image = color.image
  r.image = roughness.image
  n.image = normal.image
  configureMaps(c, r, n, repeatU, repeatV)
  return { map: c, roughnessMap: r, normalMap: n }
}

export function useWallPbrMaps(lengthCm: number, heightCm: number) {
  const [color, roughness, normal] = useTexture([...WALL])
  // ~90 cm de motif bois (mélaminé / contreplaqué clair)
  const u = Math.max(0.8, lengthCm / 90)
  const v = Math.max(0.8, heightCm / 90)
  const maps = useMemo(
    () => cloneTrio(color, roughness, normal, u, v),
    [color, roughness, normal, u, v],
  )
  useLayoutEffect(() => {
    return () => {
      maps.map.dispose()
      maps.roughnessMap.dispose()
      maps.normalMap.dispose()
    }
  }, [maps])
  return maps
}

export function useCarpetPbrMaps(widthCm: number, depthCm: number) {
  const [color, roughness, normal] = useTexture([...CARPET])
  // Moquette ~1 m de tile
  const u = Math.max(1, widthCm / 100)
  const v = Math.max(1, depthCm / 100)
  const maps = useMemo(
    () => cloneTrio(color, roughness, normal, u, v),
    [color, roughness, normal, u, v],
  )
  useLayoutEffect(() => {
    return () => {
      maps.map.dispose()
      maps.roughnessMap.dispose()
      maps.normalMap.dispose()
    }
  }, [maps])
  return maps
}

/** Sol hall : teinte unie, pas de maps lourdes. */
export function hallFloorProps() {
  return {
    color: '#d8d2c8',
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.25,
  } as const
}

/** Empêche RepeatWrapping fantôme sur textures non clonées. */
export function resetSharedWrap(tex: Texture) {
  tex.wrapS = ClampToEdgeWrapping
  tex.wrapT = ClampToEdgeWrapping
}
