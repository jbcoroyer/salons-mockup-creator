import type { StorageAdapter } from '@/lib/storage'
import { storage as defaultStorage } from '@/lib/storage'
import type {
  ProjectMeta,
  ProjectSnapshot,
  StoredAssetMeta,
} from '@/lib/projectTypes'
import { STORAGE_KEYS } from '@/lib/projectTypes'
import type { VisualAsset } from '@/lib/assets'

/**
 * Persistance projets + assets (preview blob) via StorageAdapter.
 * Local = IndexedDB ; cloud = même API plus tard (Supabase).
 */
export class ProjectRepository {
  constructor(private readonly db: StorageAdapter = defaultStorage) {}

  async listProjects(): Promise<ProjectMeta[]> {
    const ids =
      (await this.db.get<string[]>(STORAGE_KEYS.projectIndex)) ?? []
    const metas: ProjectMeta[] = []
    for (const id of ids) {
      const meta = await this.db.get<ProjectMeta>(STORAGE_KEYS.projectMeta(id))
      if (!meta) continue
      const thumb = await this.loadThumbnailBlob(id)
      const hasThumbnail = Boolean(thumb)
      metas.push({
        ...meta,
        hasThumbnail,
        thumbnailUrl: thumb ? URL.createObjectURL(thumb) : undefined,
      })
    }
    return metas.sort((a, b) => b.updatedAt - a.updatedAt)
  }

  async getActiveProjectId(): Promise<string | undefined> {
    return this.db.get<string>(STORAGE_KEYS.activeProjectId)
  }

  async setActiveProjectId(id: string): Promise<void> {
    await this.db.set(STORAGE_KEYS.activeProjectId, id)
  }

  async loadProject(
    id: string,
  ): Promise<{ snapshot: ProjectSnapshot; assets: Record<string, VisualAsset> } | null> {
    const snapshot = await this.db.get<ProjectSnapshot>(
      STORAGE_KEYS.projectData(id),
    )
    if (!snapshot) return null

    const assets: Record<string, VisualAsset> = {}
    for (const assetId of snapshot.assetIds) {
      const loaded = await this.loadAsset(assetId)
      if (loaded) assets[assetId] = loaded
    }
    return { snapshot, assets }
  }

  async saveProject(
    snapshot: ProjectSnapshot,
    assets: Record<string, VisualAsset>,
    options?: { thumbnail?: Blob | null },
  ): Promise<void> {
    const existingThumb = await this.loadThumbnailBlob(snapshot.id)
    const hasThumbnail =
      options?.thumbnail !== undefined
        ? options.thumbnail != null
        : Boolean(existingThumb)

    const meta: ProjectMeta = {
      id: snapshot.id,
      name: snapshot.name,
      updatedAt: snapshot.updatedAt,
      createdAt: snapshot.createdAt,
      presetId: snapshot.selectedPresetId,
      areaM2: snapshot.areaM2,
      hasThumbnail,
    }

    const index =
      (await this.db.get<string[]>(STORAGE_KEYS.projectIndex)) ?? []
    if (!index.includes(snapshot.id)) {
      index.push(snapshot.id)
      await this.db.set(STORAGE_KEYS.projectIndex, index)
    }

    await this.db.set(STORAGE_KEYS.projectMeta(snapshot.id), meta)
    await this.db.set(STORAGE_KEYS.projectData(snapshot.id), snapshot)
    await this.db.set(STORAGE_KEYS.activeProjectId, snapshot.id)

    if (options?.thumbnail) {
      await this.saveThumbnail(snapshot.id, options.thumbnail)
    }

    for (const asset of Object.values(assets)) {
      await this.saveAsset(asset)
    }

    // Nettoie les assets orphelins de ce projet (option soft : on garde
    // tous les assets référencés ; les non listés restent pour réemploi).
  }

  async saveThumbnail(projectId: string, blob: Blob): Promise<void> {
    await this.db.set(STORAGE_KEYS.projectThumbnail(projectId), blob)
    const meta = await this.db.get<ProjectMeta>(
      STORAGE_KEYS.projectMeta(projectId),
    )
    if (meta && !meta.hasThumbnail) {
      await this.db.set(STORAGE_KEYS.projectMeta(projectId), {
        ...meta,
        hasThumbnail: true,
      })
    }
  }

  async loadThumbnailBlob(projectId: string): Promise<Blob | null> {
    return (
      (await this.db.get<Blob>(STORAGE_KEYS.projectThumbnail(projectId))) ??
      null
    )
  }

  async deleteProject(id: string): Promise<void> {
    const snapshot = await this.db.get<ProjectSnapshot>(
      STORAGE_KEYS.projectData(id),
    )
    await this.db.delete(STORAGE_KEYS.projectMeta(id))
    await this.db.delete(STORAGE_KEYS.projectData(id))
    await this.db.delete(STORAGE_KEYS.projectThumbnail(id))
    const index =
      (await this.db.get<string[]>(STORAGE_KEYS.projectIndex)) ?? []
    await this.db.set(
      STORAGE_KEYS.projectIndex,
      index.filter((x) => x !== id),
    )
    const active = await this.getActiveProjectId()
    if (active === id) await this.db.delete(STORAGE_KEYS.activeProjectId)

    // Ne supprime pas forcément les blobs assets (partagés) — seulement
    // ceux uniquement liés si on voulait GC ; pour l’instant on laisse.
    void snapshot
  }

  async saveAsset(
    asset: VisualAsset,
    options?: { originalFile?: Blob; forcePreview?: boolean },
  ): Promise<void> {
    const metaKey = STORAGE_KEYS.assetMeta(asset.id)
    const previewKey = STORAGE_KEYS.assetPreview(asset.id)
    const originalKey = STORAGE_KEYS.assetOriginal(asset.id)
    const existingMeta = await this.db.get<StoredAssetMeta>(metaKey)
    const existingPreview = await this.db.get<Blob>(previewKey)

    const force =
      Boolean(options?.forcePreview) ||
      existingMeta?.needsReoptimize === true ||
      !existingPreview

    const finalPreview = force
      ? await displayUrlToBlob(asset.displayUrl)
      : existingPreview

    const meta: StoredAssetMeta = {
      id: asset.id,
      name: asset.name,
      mime: asset.mime,
      sourceKey: asset.sourceKey,
      originalWidth: asset.originalWidth,
      originalHeight: asset.originalHeight,
      displayWidth: asset.displayWidth,
      displayHeight: asset.displayHeight,
      createdAt: existingMeta?.createdAt ?? asset.createdAt,
      previewMime: finalPreview.type || 'image/jpeg',
      needsReoptimize: asset.needsReoptimize ?? false,
    }
    await this.db.set(metaKey, meta)
    await this.db.set(previewKey, finalPreview)

    if (options?.originalFile) {
      await this.db.set(originalKey, options.originalFile)
    }
  }

  async loadAsset(id: string): Promise<VisualAsset | null> {
    const meta = await this.db.get<StoredAssetMeta>(STORAGE_KEYS.assetMeta(id))
    const blob = await this.db.get<Blob>(STORAGE_KEYS.assetPreview(id))
    if (!meta || !blob) return null
    const displayUrl = URL.createObjectURL(blob)
    const { isDisplayUrlBlack } = await import('@/lib/assets')
    const black =
      meta.needsReoptimize === true || (await isDisplayUrlBlack(displayUrl))
    return {
      id: meta.id,
      name: meta.name,
      mime: meta.mime,
      sourceKey: meta.sourceKey,
      originalWidth: meta.originalWidth,
      originalHeight: meta.originalHeight,
      displayUrl,
      displayWidth: meta.displayWidth,
      displayHeight: meta.displayHeight,
      createdAt: meta.createdAt,
      needsReoptimize: black,
    }
  }

  async loadAssetOriginal(id: string): Promise<Blob | null> {
    return (await this.db.get<Blob>(STORAGE_KEYS.assetOriginal(id))) ?? null
  }

  async deleteAsset(id: string): Promise<void> {
    await this.db.delete(STORAGE_KEYS.assetMeta(id))
    await this.db.delete(STORAGE_KEYS.assetPreview(id))
    await this.db.delete(STORAGE_KEYS.assetOriginal(id))
  }
}

export const projectRepository = new ProjectRepository()

async function displayUrlToBlob(displayUrl: string): Promise<Blob> {
  if (displayUrl.startsWith('blob:') || displayUrl.startsWith('http')) {
    const res = await fetch(displayUrl)
    return res.blob()
  }
  // data URL
  const res = await fetch(displayUrl)
  return res.blob()
}
