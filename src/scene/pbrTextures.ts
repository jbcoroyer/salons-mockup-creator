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
  type BufferGeometry,
  type Texture,
} from 'three'
import type { WallMaterial } from '@/presets'

const WALL_WOOD = [
  '/textures/wall/Color.jpg',
  '/textures/wall/Roughness.jpg',
  '/textures/wall/Normal.jpg',
] as const

const WALL_WHITE = [
  '/textures/wall-white/Color.jpg',
  '/textures/wall-white/Roughness.jpg',
  '/textures/wall-white/Normal.jpg',
] as const

const CARPET = [
  '/textures/carpet/Color.jpg',
  '/textures/carpet/Roughness.jpg',
  '/textures/carpet/Normal.jpg',
  '/textures/carpet/AO.jpg',
] as const

const HALL = [
  '/textures/hall/Color.jpg',
  '/textures/hall/Roughness.png',
  '/textures/hall/Normal.jpg',
] as const

const LAMINATE = [
  '/textures/furniture/laminate/Color.jpg',
  '/textures/furniture/laminate/Roughness.jpg',
  '/textures/furniture/laminate/Normal.jpg',
] as const

const FABRIC = [
  '/textures/furniture/fabric/Color.jpg',
  '/textures/furniture/fabric/Roughness.jpg',
  '/textures/furniture/fabric/Normal.jpg',
] as const

const METAL = [
  '/textures/furniture/metal/Color.jpg',
  '/textures/furniture/metal/Roughness.jpg',
  '/textures/furniture/metal/Normal.jpg',
] as const

export type PbrMaps = {
  map: Texture
  roughnessMap: Texture
  normalMap: Texture
  aoMap?: Texture
  /** Force normale douce — évite l’aspect « bruit procédural ». */
  normalScale: Vector2
}

export type FurnitureSurface = 'laminate' | 'fabric' | 'metal' | 'glass'

/** Bois clair seulement si le preset le demande ; sinon panneau blanc. */
export function wallUsesWoodMaps(material: WallMaterial | undefined): boolean {
  return material === 'lightWood'
}

export function furnitureSurfaceFromPbr(
  metalness: number,
  roughness: number,
  transparent: boolean,
): FurnitureSurface {
  if (transparent || roughness < 0.14) return 'glass'
  if (metalness >= 0.45) return 'metal'
  if (roughness >= 0.66) return 'fabric'
  return 'laminate'
}

/** aoMap Three.js lit uv1 — recopier uv si absent. */
export function ensureUv1(geometry: BufferGeometry) {
  if (geometry.getAttribute('uv') && !geometry.getAttribute('uv1')) {
    geometry.setAttribute('uv1', geometry.getAttribute('uv'))
  }
}

function configureMaps(
  textures: Texture[],
  repeatU: number,
  repeatV: number,
  colorIndex = 0,
) {
  textures.forEach((t, i) => {
    t.colorSpace = i === colorIndex ? SRGBColorSpace : NoColorSpace
    t.wrapS = RepeatWrapping
    t.wrapT = RepeatWrapping
    t.repeat.set(repeatU, repeatV)
    t.anisotropy = 8
    t.minFilter = LinearMipmapLinearFilter
    t.magFilter = LinearFilter
    t.needsUpdate = true
  })
}

function cloneMaps(
  sources: Texture[],
  repeatU: number,
  repeatV: number,
  normalScale: [number, number],
  withAo = false,
): PbrMaps {
  const clones = sources.map((src) => {
    const c = src.clone()
    c.image = src.image
    return c
  })
  configureMaps(clones, repeatU, repeatV)
  const maps: PbrMaps = {
    map: clones[0]!,
    roughnessMap: clones[1]!,
    normalMap: clones[2]!,
    normalScale: new Vector2(normalScale[0], normalScale[1]),
  }
  if (withAo && clones[3]) maps.aoMap = clones[3]
  return maps
}

function disposeMaps(maps: PbrMaps) {
  maps.map.dispose()
  maps.roughnessMap.dispose()
  maps.normalMap.dispose()
  maps.aoMap?.dispose()
}

/**
 * Bois clair — tile large (~2,8 m) + normale douce
 * pour un grain lisible sans répétition « automatique ».
 * Asset : AmbientCG Wood087 2K (CC0).
 */
export function useWallPbrMaps(
  lengthCm: number,
  heightCm: number,
  material?: WallMaterial,
): PbrMaps {
  const wood = wallUsesWoodMaps(material)
  const textures = useTexture([...(wood ? WALL_WOOD : WALL_WHITE)]) as [
    Texture,
    Texture,
    Texture,
  ]
  const tile = wood ? 280 : 180
  const u = Math.max(0.4, lengthCm / tile)
  const v = Math.max(0.4, heightCm / tile)
  const n = wood ? 0.16 : 0.12
  const maps = useMemo(
    () => cloneMaps(textures, u, v, [n, n]),
    [textures, u, v, n],
  )
  useLayoutEffect(() => () => disposeMaps(maps), [maps])
  return maps
}

/**
 * Moquette salon — tile ~2,2 m, motif fibre (plus de damier).
 * Asset : AmbientCG Carpet016 2K (CC0).
 */
export function useCarpetPbrMaps(widthCm: number, depthCm: number): PbrMaps {
  const textures = useTexture([...CARPET]) as [
    Texture,
    Texture,
    Texture,
    Texture,
  ]
  const tile = 220
  const u = Math.max(0.65, widthCm / tile)
  const v = Math.max(0.65, depthCm / tile)
  const maps = useMemo(
    () => cloneMaps(textures, u, v, [0.28, 0.28], true),
    [textures, u, v],
  )
  useLayoutEffect(() => () => disposeMaps(maps), [maps])
  return maps
}

/**
 * Sol hall béton mat — tile large (~5 m) + roughness + normale soft.
 */
export function useHallFloorPbrMaps(sizeCm = 5000): PbrMaps {
  const textures = useTexture([...HALL]) as [Texture, Texture, Texture]
  const tile = 520
  const r = Math.max(2, sizeCm / tile)
  const maps = useMemo(
    () => cloneMaps(textures, r, r, [0.18, 0.18]),
    [textures, r],
  )
  useLayoutEffect(() => () => disposeMaps(maps), [maps])
  return maps
}

/** Maps micro-détail mobilier BF (stratifié / tissu / chrome). */
export function useFurnitureSurfaceMaps(): Record<
  Exclude<FurnitureSurface, 'glass'>,
  PbrMaps
> {
  const laminate = useTexture([...LAMINATE]) as [Texture, Texture, Texture]
  const fabric = useTexture([...FABRIC]) as [Texture, Texture, Texture]
  const metal = useTexture([...METAL]) as [Texture, Texture, Texture]
  const maps = useMemo(
    () => ({
      laminate: cloneMaps(laminate, 2.4, 2.4, [0.18, 0.18]),
      fabric: cloneMaps(fabric, 3.2, 3.2, [0.32, 0.32]),
      metal: cloneMaps(metal, 1.6, 1.6, [0.12, 0.12]),
    }),
    [laminate, fabric, metal],
  )
  useLayoutEffect(
    () => () => {
      disposeMaps(maps.laminate)
      disposeMaps(maps.fabric)
      disposeMaps(maps.metal)
    },
    [maps],
  )
  return maps
}

/** Sol hall fallback mat. */
export function hallFloorProps() {
  return {
    color: '#5c636c',
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.08,
  } as const
}

export function resetSharedWrap(tex: Texture) {
  tex.wrapS = ClampToEdgeWrapping
  tex.wrapT = ClampToEdgeWrapping
}
