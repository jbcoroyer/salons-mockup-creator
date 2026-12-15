import type { OpenCorner } from '@/lib/standGeometry'
import type { CameraMode } from '@/lib/projectTypes'
import { normalizeCameraMode } from '@/lib/projectTypes'

export type { CameraMode }
export { normalizeCameraMode }

/** Élévation iso classique (arcsin(1/√3) ≈ 35,264°). */
export const ISO_ELEVATION_RAD = Math.atan(1 / Math.SQRT2)

/** Labels FR pour l’UI clay. */
export const CAMERA_PRESET_OPTIONS: {
  id: Exclude<CameraMode, 'orbit'>
  label: string
  hint: string
}[] = [
  {
    id: 'aisle',
    label: 'Allée',
    hint: 'Vue libre hauteur d’œil',
  },
  {
    id: 'face',
    label: 'Face',
    hint: 'Face allée, cadrage frontal',
  },
  {
    id: 'corner',
    label: '3/4',
    hint: 'Coin élevé, composition',
  },
  {
    id: 'iso',
    label: 'Iso',
    hint: 'Isométrique orthographique',
  },
  {
    id: 'top',
    label: 'Dessus',
    hint: 'Plan sol (vue zenith)',
  },
]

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

/** Hauteur d’œil DA / visiteur (cm). */
export const EYE_HEIGHT_CM = 165

/**
 * Position caméra côté allée (face visiteur) selon le coin ouvert.
 * Regarde vers le coin fermé / murs de fond.
 */
export function aisleCameraPosition(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const reach = Math.max(widthCm, depthCm) * 0.75 + 280 + extra
  const y = EYE_HEIGHT_CM
  switch (corner) {
    case 'front-left':
      return [-reach * 0.55, y, -reach * 0.85]
    case 'back-right':
      return [reach * 0.55, y, reach * 0.85]
    case 'back-left':
      return [-reach * 0.55, y, reach * 0.85]
    case 'none':
      return [0, y, -reach]
    case 'front-right':
    default:
      return [reach * 0.55, y, -reach * 0.85]
  }
}

/** Face pure : caméra centrée sur l’ouverture allée, hauteur d’œil. */
export function faceCameraPosition(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const reach = Math.max(widthCm, depthCm) * 0.9 + 320 + extra
  const y = EYE_HEIGHT_CM
  switch (corner) {
    case 'front-left':
      return [0, y, -reach]
    case 'back-right':
      return [0, y, reach]
    case 'back-left':
      return [0, y, reach]
    case 'none':
      return [0, y, -reach]
    case 'front-right':
    default:
      return [0, y, -reach]
  }
}

/** Vue 3/4 élevée (perspective composition). */
export function cornerCameraPosition(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const dist = Math.max(widthCm, depthCm) * 0.95 + 420 + extra
  const y = Math.max(220, dist * 0.42)
  const a = dist * 0.72
  switch (corner) {
    case 'front-left':
      return [-a, y, -a * 0.9]
    case 'back-right':
      return [a, y, a * 0.9]
    case 'back-left':
      return [-a, y, a * 0.9]
    case 'none':
      return [a * 0.35, y, -a]
    case 'front-right':
    default:
      return [a, y, -a * 0.9]
  }
}

/** Vue dessus (zenith) — caméra ortho au-dessus du centre. */
export function topCameraPosition(
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const y = Math.max(widthCm, depthCm) * 1.4 + 600 + extra
  return [0, y, 0.01]
}

export function topOrthoZoom(widthCm: number, depthCm: number): number {
  const span = Math.max(widthCm, depthCm) * 1.35 + 160
  return Math.min(2.4, Math.max(0.2, 880 / span))
}

export function isOrthoPreset(mode: CameraMode | undefined): boolean {
  const m = normalizeCameraMode(mode)
  return m === 'iso' || m === 'top'
}

export function isLockedRotatePreset(mode: CameraMode | undefined): boolean {
  return isOrthoPreset(mode)
}
