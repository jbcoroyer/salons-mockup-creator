import { z } from 'zod'
import type { VisualAsset } from '@/lib/assets'
import type { ProjectSnapshot } from '@/lib/projectTypes'
import { StandSchema } from '@/presets'

const OpenCornerSchema = z.enum([
  'none',
  'front-right',
  'front-left',
  'back-right',
  'back-left',
])

/** Version du format fichier `.stand.json`. */
export const PROJECT_FILE_VERSION = 1 as const

export const ProjectFileAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  mime: z.string(),
  sourceKey: z.string(),
  originalWidth: z.number().positive(),
  originalHeight: z.number().positive(),
  displayWidth: z.number().positive(),
  displayHeight: z.number().positive(),
  createdAt: z.number(),
  needsReoptimize: z.boolean().optional(),
  /** Preview portable (data URL) — refs visuels pour round-trip fichier. */
  previewDataUrl: z.string().optional(),
})

export type ProjectFileAsset = z.infer<typeof ProjectFileAssetSchema>

export const ProjectFileSchema = z.object({
  format: z.literal('studio-stand'),
  version: z.literal(PROJECT_FILE_VERSION),
  exportedAt: z.number(),
  project: z.object({
    id: z.string(),
    name: z.string(),
    updatedAt: z.number(),
    createdAt: z.number(),
    selectedPresetId: z.string(),
    areaM2: z.number().positive(),
    openCorner: OpenCornerSchema,
    stand: StandSchema,
    assetIds: z.array(z.string()),
    showGrid: z.boolean(),
    showAxes: z.boolean(),
    showUpperStructure: z.boolean(),
    showBleedOverlay: z.boolean(),
    cameraMode: z
      .enum(['orbit', 'aisle', 'face', 'iso', 'top', 'corner'])
      .optional(),
  }),
  assets: z.array(ProjectFileAssetSchema),
})

export type ProjectFile = z.infer<typeof ProjectFileSchema>

export const LOCAL_AUTOSAVE_KEY = 'studio-stand:autosave:v1'

async function blobOrUrlToDataUrl(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url)
    const blob = await res.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } catch {
    return undefined
  }
}

/**
 * Construit un fichier projet portable (stand, items mur, mobilier, refs visuels).
 */
export async function buildProjectFile(
  snapshot: ProjectSnapshot,
  assets: Record<string, VisualAsset>,
  options?: { includePreviews?: boolean },
): Promise<ProjectFile> {
  const includePreviews = options?.includePreviews !== false
  const assetList: ProjectFileAsset[] = []

  for (const id of snapshot.assetIds) {
    const asset = assets[id]
    if (!asset) continue
    const entry: ProjectFileAsset = {
      id: asset.id,
      name: asset.name,
      mime: asset.mime,
      sourceKey: asset.sourceKey,
      originalWidth: asset.originalWidth,
      originalHeight: asset.originalHeight,
      displayWidth: asset.displayWidth,
      displayHeight: asset.displayHeight,
      createdAt: asset.createdAt,
      needsReoptimize: asset.needsReoptimize,
    }
    if (includePreviews) {
      entry.previewDataUrl = await blobOrUrlToDataUrl(asset.displayUrl)
    }
    assetList.push(entry)
  }

  return {
    format: 'studio-stand',
    version: PROJECT_FILE_VERSION,
    exportedAt: Date.now(),
    project: {
      id: snapshot.id,
      name: snapshot.name,
      updatedAt: snapshot.updatedAt,
      createdAt: snapshot.createdAt,
      selectedPresetId: snapshot.selectedPresetId,
      areaM2: snapshot.areaM2,
      openCorner: snapshot.openCorner,
      stand: structuredClone(snapshot.stand),
      assetIds: [...snapshot.assetIds],
      showGrid: snapshot.showGrid,
      showAxes: snapshot.showAxes,
      showUpperStructure: snapshot.showUpperStructure,
      showBleedOverlay: snapshot.showBleedOverlay,
      cameraMode: snapshot.cameraMode,
    },
    assets: assetList,
  }
}

/** Sérialise en JSON indenté. */
export function serializeProjectFile(file: ProjectFile): string {
  return `${JSON.stringify(file, null, 2)}\n`
}

/** Parse + valide un JSON projet. */
export function parseProjectFile(raw: string): ProjectFile {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('Fichier JSON invalide')
  }
  const parsed = ProjectFileSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error(
      `Projet incompatible : ${parsed.error.issues[0]?.message ?? 'schéma'}`,
    )
  }
  return parsed.data
}

export function projectFileToSnapshot(file: ProjectFile): ProjectSnapshot {
  const p = file.project
  return {
    id: p.id,
    name: p.name,
    updatedAt: p.updatedAt,
    createdAt: p.createdAt,
    selectedPresetId: p.selectedPresetId,
    areaM2: p.areaM2,
    openCorner: p.openCorner,
    stand: {
      ...p.stand,
      placedItems: p.stand.placedItems ?? [],
      furniture: p.stand.furniture ?? [],
    },
    assetIds: p.assetIds,
    showGrid: p.showGrid,
    showAxes: p.showAxes,
    showUpperStructure: p.showUpperStructure,
    showBleedOverlay: p.showBleedOverlay,
    cameraMode: p.cameraMode,
  }
}

/** Reconstitue les VisualAsset depuis les data URLs du fichier. */
export function projectFileToAssets(
  file: ProjectFile,
): Record<string, VisualAsset> {
  const out: Record<string, VisualAsset> = {}
  for (const a of file.assets) {
    out[a.id] = {
      id: a.id,
      name: a.name,
      mime: a.mime,
      sourceKey: a.sourceKey,
      originalWidth: a.originalWidth,
      originalHeight: a.originalHeight,
      displayUrl: a.previewDataUrl ?? '',
      displayWidth: a.displayWidth,
      displayHeight: a.displayHeight,
      createdAt: a.createdAt,
      needsReoptimize: a.needsReoptimize ?? !a.previewDataUrl,
    }
  }
  return out
}

export function downloadProjectJson(json: string, filename: string): void {
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.json') ? filename : `${filename}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function safeFilename(name: string): string {
  const base = name
    .trim()
    .replace(/[^\w\-àâäéèêëïîôùûüçÀÂÄÉÈÊËÏÎÔÙÛÜÇ\s]+/gi, '')
    .replace(/\s+/g, '-')
    .slice(0, 48)
  return base || 'stand'
}

/** Autosave structurelle (sans previews) dans localStorage. */
export function writeLocalAutosave(file: ProjectFile): void {
  try {
    const slim: ProjectFile = {
      ...file,
      assets: file.assets.map(({ previewDataUrl: _p, ...rest }) => rest),
    }
    localStorage.setItem(LOCAL_AUTOSAVE_KEY, serializeProjectFile(slim))
  } catch (err) {
    console.warn('[projectFile] localStorage autosave failed', err)
  }
}

export function readLocalAutosave(): ProjectFile | null {
  try {
    const raw = localStorage.getItem(LOCAL_AUTOSAVE_KEY)
    if (!raw) return null
    return parseProjectFile(raw)
  } catch {
    return null
  }
}

export function clearLocalAutosave(): void {
  try {
    localStorage.removeItem(LOCAL_AUTOSAVE_KEY)
  } catch {
    /* ignore */
  }
}
