import type { CatalogLight } from '@/catalog/lights'
import type { PlacedLight } from '@/presets'

export const LIGHT_SNAP_CM = 5

export function snapLightCoord(v: number, step = LIGHT_SNAP_CM): number {
  return Math.round(v / step) * step
}

export function snapLightPose(
  x: number,
  y: number,
  z: number,
  rotationY = 0,
): { x: number; y: number; z: number; rotationY: number } {
  const rot = ((Math.round(rotationY / 15) % 24) + 24) % 24
  return {
    x: snapLightCoord(x),
    y: snapLightCoord(y),
    z: snapLightCoord(z),
    rotationY: rot * 15,
  }
}

/** Garde le point dans le rectangle stand (axes), Y libre. */
export function clampLightToStand(
  x: number,
  z: number,
  widthAxis: number,
  depthAxis: number,
  catalog: CatalogLight,
): { x: number; z: number } {
  const halfW = widthAxis / 2
  const halfD = depthAxis / 2
  const marginX = Math.min(catalog.width / 2, 20)
  const marginZ = Math.min(catalog.depth / 2, 20)
  return {
    x: Math.min(Math.max(x, -halfW + marginX), halfW - marginX),
    z: Math.min(Math.max(z, -halfD + marginZ), halfD - marginZ),
  }
}

export function createPlacedLight(
  catalog: CatalogLight,
  x: number,
  z: number,
  y?: number,
  rotationY = 0,
): PlacedLight {
  const pose = snapLightPose(x, y ?? catalog.defaultY, z, rotationY)
  return {
    id: `light-${crypto.randomUUID().slice(0, 8)}`,
    catalogId: catalog.id,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    rotationY: pose.rotationY,
    intensity: catalog.defaultIntensity,
    kelvin: catalog.defaultKelvin,
    beamDeg: catalog.defaultBeamDeg,
    locked: false,
    hidden: false,
  }
}

/**
 * Puissance lumineuse (lm) → `SpotLight.power` / `PointLight.power`.
 * Dimensionnée pour dominer le fill hall localement (sinon Kelvin /
 * intensité quasi invisibles en 3D).
 */
export function lightRenderPower(
  kind: CatalogLight['kind'],
  intensityPct: number,
): number {
  const t = Math.min(100, Math.max(0, intensityPct)) / 100
  switch (kind) {
    case 'spot':
      return 1200 + t * 28000
    case 'wash':
      return 1600 + t * 34000
    case 'recessed':
      return 1000 + t * 22000
    case 'pendant':
      return 900 + t * 18000
    case 'led':
    default:
      return 800 + t * 16000
  }
}

/** @deprecated Prefer lightRenderPower — candela dérivée (power / 4π). */
export function lightRenderIntensity(
  kind: CatalogLight['kind'],
  intensityPct: number,
): number {
  return lightRenderPower(kind, intensityPct) / (4 * Math.PI)
}
