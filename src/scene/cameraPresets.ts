import type { OpenCorner } from '@/lib/standGeometry'
import type { CameraMode } from '@/lib/projectTypes'

export type { CameraMode }

/** Élévation iso classique (arcsin(1/√3) ≈ 35,264°). */
export const ISO_ELEVATION_RAD = Math.atan(1 / Math.SQRT2)

/**
 * Position caméra isométrique (azimut 45°, élévation ~35°)
 * depuis le côté allée / coin ouvert, regardant le stand.
 */
export function isoCameraPosition(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const dist = Math.max(widthCm, depthCm) * 1.15 + 480 + extra
  const r = dist * Math.cos(ISO_ELEVATION_RAD)
  const y = dist * Math.sin(ISO_ELEVATION_RAD)
  const a = r / Math.SQRT2
  switch (corner) {
    case 'front-left':
      return [-a, y, -a]
    case 'back-right':
      return [a, y, a]
    case 'back-left':
      return [-a, y, a]
    case 'none':
      return [a, y, -a]
    case 'front-right':
    default:
      return [a, y, -a]
  }
}

/** Zoom ortho pour cadrer le stand (unités cm). */
export function isoOrthoZoom(widthCm: number, depthCm: number): number {
  const span = Math.max(widthCm, depthCm) * 1.75 + 280
  return Math.min(2.2, Math.max(0.22, 920 / span))
}
