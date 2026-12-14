import { useLayoutEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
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

const HALL = [
  '/textures/hall/Color.jpg',
  '/textures/hall/Roughness.jpg',
  '/textures/hall/Normal.jpg',
] as const

export type PbrMaps = {
  map: Texture
  roughnessMap: Texture
  normalMap: Texture
  /** Force normale douce — évite l’aspect « bruit procédural ». */
  normalScale: Vector2
}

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
    // Tiling large = moins de répétition visible (« humain »)
    t.repeat.set(repeatU, repeatV)
    t.anisotropy = 8
    t.minFilter = LinearMipmapLinearFilter
    t.magFilter = LinearFilter
    t.needsUpdate = true
  }
}

function cloneTrio(
  color: Texture,
  roughness: Texture,
  normal: Texture,
  repeatU: number,
  repeatV: number,
  normalScale: [number, number],
): PbrMaps {
  const c = color.clone()
  const r = roughness.clone()
  const n = normal.clone()
  c.image = color.image
  r.image = roughness.image
  n.image = normal.image
  configureMaps(c, r, n, repeatU, repeatV)
  return {
    map: c,
    roughnessMap: r,
    normalMap: n,
    normalScale: new Vector2(normalScale[0], normalScale[1]),
  }
}

/**
 * Bois clair / mélaminé — tile large (~2,8 m) + normale très douce
 * pour un grain lisible sans répétition « automatique ».
 * Asset : AmbientCG Wood087 (CC0).
 */
export function useWallPbrMaps(lengthCm: number, heightCm: number): PbrMaps {
  const textures = useTexture([...WALL]) as [Texture, Texture, Texture]
  const [color, roughness, normal] = textures
  const tile = 280 // cm — moins de repeats sur un mur BF
  const u = Math.max(0.4, lengthCm / tile)
  const v = Math.max(0.4, heightCm / tile)
  const maps = useMemo(
    () => cloneTrio(color, roughness, normal, u, v, [0.08, 0.08]),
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

/**
 * Moquette — tile ~1,8 m, normale douce, env bas (anti-jaune).
 * Asset : AmbientCG Carpet008 (CC0).
 */
export function useCarpetPbrMaps(widthCm: number, depthCm: number): PbrMaps {
  const textures = useTexture([...CARPET]) as [Texture, Texture, Texture]
  const [color, roughness, normal] = textures
  const tile = 180
  const u = Math.max(0.65, widthCm / tile)
  const v = Math.max(0.65, depthCm / tile)
  const maps = useMemo(
    () => cloneTrio(color, roughness, normal, u, v, [0.22, 0.22]),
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

/**
 * Sol hall béton mat — tile large (~5 m) + normale soft.
 * Asset : AmbientCG Concrete034 (CC0).
 */
export function useHallFloorPbrMaps(sizeCm = 5000): PbrMaps {
  const textures = useTexture([...HALL]) as [Texture, Texture, Texture]
  const [color, roughness, normal] = textures
  const tile = 520 // cm — peu de repeats visibles
  const r = Math.max(2, sizeCm / tile)
  const maps = useMemo(
    () => cloneTrio(color, roughness, normal, r, r, [0.14, 0.14]),
    [color, roughness, normal, r],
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

/** Sol hall fallback mat. */
export function hallFloorProps() {
  return {
    color: '#5c636c',
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.12,
  } as const
}

export function resetSharedWrap(tex: Texture) {
  tex.wrapS = ClampToEdgeWrapping
  tex.wrapT = ClampToEdgeWrapping
}
