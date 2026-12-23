import {
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Material,
  type Mesh,
  type Object3D,
} from 'three'
import {
  furnitureSurfaceFromPbr,
  type FurnitureSurface,
  type PbrMaps,
} from './pbrTextures'

export type FurnitureMaps = Record<
  Exclude<FurnitureSurface, 'glass'>,
  PbrMaps
>

function applyMaps(
  mat: MeshStandardMaterial,
  maps: PbrMaps,
  env: number,
) {
  mat.map = maps.map
  mat.roughnessMap = maps.roughnessMap
  mat.normalMap = maps.normalMap
  mat.normalScale.copy(maps.normalScale)
  mat.envMapIntensity = env
  mat.needsUpdate = true
}

/** MeshPhysicalMaterial.copy(MeshStandardMaterial) plante (clearcoatNormalScale). */
function physicalFromStandard(
  std: MeshStandardMaterial,
  extras: {
    clearcoat: number
    clearcoatRoughness: number
    roughness?: number
    metalness?: number
    transparent?: boolean
    opacity?: number
    depthWrite?: boolean
    envMapIntensity?: number
  },
): MeshPhysicalMaterial {
  const physical = new MeshPhysicalMaterial({
    color: std.color.clone(),
    map: std.map,
    roughnessMap: std.roughnessMap,
    metalnessMap: std.metalnessMap,
    normalMap: std.normalMap,
    roughness: extras.roughness ?? std.roughness,
    metalness: extras.metalness ?? std.metalness,
    transparent: extras.transparent ?? std.transparent,
    opacity: extras.opacity ?? std.opacity,
    depthWrite: extras.depthWrite ?? std.depthWrite,
    envMapIntensity: extras.envMapIntensity ?? std.envMapIntensity,
    side: std.side,
    clearcoat: extras.clearcoat,
    clearcoatRoughness: extras.clearcoatRoughness,
  })
  if (std.normalScale) physical.normalScale.copy(std.normalScale)
  return physical
}

/** Applique micro-PBR + verre satin sur un matériau cloné. */
export function dressFurnitureMaterial(
  source: Material,
  maps: FurnitureMaps,
): Material {
  const std = source as MeshStandardMaterial
  if (!std.isMeshStandardMaterial) return source.clone()

  const surface = furnitureSurfaceFromPbr(
    std.metalness ?? 0,
    std.roughness ?? 0.6,
    Boolean(std.transparent),
  )

  if (surface === 'glass') {
    return physicalFromStandard(std, {
      clearcoat: 0.7,
      clearcoatRoughness: 0.14,
      roughness: Math.min(std.roughness ?? 0.08, 0.12),
      metalness: 0.04,
      transparent: true,
      opacity: std.opacity ?? 0.32,
      depthWrite: false,
      envMapIntensity: 0.55,
    })
  }

  const copy = std.clone()
  if (surface === 'metal') {
    applyMaps(copy, maps.metal, 0.62)
    copy.metalness = Math.max(copy.metalness, 0.82)
    copy.roughness = Math.min(copy.roughness, 0.28)
    return physicalFromStandard(copy, {
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    })
  }

  applyMaps(
    copy,
    surface === 'fabric' ? maps.fabric : maps.laminate,
    surface === 'fabric' ? 0.16 : 0.28,
  )
  return copy
}

export function dressFurnitureTree(root: Object3D, maps: FurnitureMaps) {
  root.traverse((obj) => {
    const mesh = obj as Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.receiveShadow = true
    const src = mesh.material
    if (Array.isArray(src)) {
      mesh.material = src.map((m) => (m ? dressFurnitureMaterial(m, maps) : m))
    } else if (src) {
      mesh.material = dressFurnitureMaterial(src, maps)
    }
  })
}
