import type { OpenCorner } from '@/lib/standGeometry'
import type { Stand } from '@/presets'

/**
 * Presets caméra persistés.
 * `orbit` = alias legacy de `aisle` (vues libres depuis l’allée).
 */
export type CameraMode =
  | 'orbit'
  | 'aisle'
  | 'face'
  | 'iso'
  | 'top'
  | 'corner'

/** Métadonnée légère pour la liste projets. */
export type ProjectMeta = {
  id: string
  name: string
  updatedAt: number
  createdAt: number
  presetId: string
  areaM2: number
  /** Vignette stand présente en stockage. */
  hasThumbnail?: boolean
  /**
   * URL objet (blob:) pour l’UI hub — éphémère, non persistée.
   * Remplie par `listProjects` / `getProjectThumbnailUrl`.
   */
  thumbnailUrl?: string
}

/** Snapshot éditeur sérialisable (sans blobs). */
export type ProjectSnapshot = {
  id: string
  name: string
  updatedAt: number
  createdAt: number
  selectedPresetId: string
  areaM2: number
  openCorner: OpenCorner
  stand: Stand
  assetIds: string[]
  showGrid: boolean
  /** @deprecated Helper axes XYZ retiré — toujours false (compat fichiers). */
  showAxes: boolean
  showUpperStructure: boolean
  showBleedOverlay: boolean
  /** Vue caméra — optionnel pour anciens snapshots. */
  cameraMode?: CameraMode
}

/** Métadonnée asset (preview blob stocké à part). */
export type StoredAssetMeta = {
  id: string
  name: string
  mime: string
  sourceKey: string
  originalWidth: number
  originalHeight: number
  displayWidth: number
  displayHeight: number
  createdAt: number
  /** MIME du blob preview (jpeg/png/webp). */
  previewMime: string
  /** Preview jugée noire au chargement. */
  needsReoptimize?: boolean
}

export const STORAGE_KEYS = {
  projectIndex: 'project:index',
  activeProjectId: 'project:activeId',
  projectMeta: (id: string) => `project:${id}:meta`,
  projectData: (id: string) => `project:${id}:data`,
  /** Vignette JPEG du stand (hub). */
  projectThumbnail: (id: string) => `project:${id}:thumbnail`,
  assetMeta: (id: string) => `asset:${id}:meta`,
  assetPreview: (id: string) => `asset:${id}:preview`,
  /** Original fichier (réoptimisation si preview noire). */
  assetOriginal: (id: string) => `asset:${id}:original`,
} as const

/** Normalise les anciens `orbit` → `aisle`. */
export function normalizeCameraMode(
  mode: CameraMode | undefined,
): Exclude<CameraMode, 'orbit'> {
  if (mode === 'iso') return 'iso'
  if (mode === 'face') return 'face'
  if (mode === 'top') return 'top'
  if (mode === 'corner') return 'corner'
  return 'aisle'
}
