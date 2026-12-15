import type { VisualAsset } from '@/lib/assets'
import { LOADING_IDS, useAppLoading } from '@/lib/appLoading'
import type { ProjectMeta, ProjectSnapshot } from '@/lib/projectTypes'
import { projectRepository } from '@/lib/projectRepository'
import {
  buildProjectThumbnailBlob,
  canCaptureSceneThumbnail,
} from '@/lib/projectThumbnail'
import {
  buildProjectFile,
  clearLocalAutosave,
  downloadProjectJson,
  parseProjectFile,
  projectFileToAssets,
  projectFileToSnapshot,
  safeFilename,
  serializeProjectFile,
  writeLocalAutosave,
} from '@/lib/projectFile'
import { localKv, storage } from '@/lib/storage'
import { STORAGE_KEYS } from '@/lib/projectTypes'
import { useEditorStore } from '@/store/editorStore'
import type { OpenCorner } from '@/lib/standGeometry'

/** Debounce autosave (coalesce rafales d’édition). */
export const AUTOSAVE_MS = 600

let saveTimer: ReturnType<typeof setTimeout> | null = null
let hydrated = false
let saving = false
/** Mutation pendant un save → relancer juste après. */
let dirtyWhileSaving = false

export type PersistenceStatus = 'idle' | 'saving' | 'saved' | 'error' | 'loading'

function newProjectId(): string {
  return crypto.randomUUID()
}

export function buildSnapshotFromStore(): ProjectSnapshot {
  const s = useEditorStore.getState()
  const now = Date.now()
  return {
    id: s.projectId,
    name: s.projectName,
    updatedAt: now,
    createdAt: s.projectCreatedAt,
    selectedPresetId: s.selectedPresetId,
    areaM2: s.areaM2,
    openCorner: s.openCorner,
    stand: structuredClone(s.stand),
    assetIds: Object.keys(s.assets),
    showGrid: false,
    showAxes: false,
    showUpperStructure: s.showUpperStructure,
    showBleedOverlay: s.showBleedOverlay,
    cameraMode: s.cameraMode,
  }
}

/** Dernière vignette écrite (évite capture WebGL à chaque autosave 600 ms). */
let lastThumbnailAt = 0
const THUMBNAIL_MIN_INTERVAL_MS = 8_000

async function resolveThumbnailForSave(
  snap: ProjectSnapshot,
  options?: { force?: boolean },
): Promise<Blob | undefined> {
  const force = options?.force === true
  const now = Date.now()
  if (!force && now - lastThumbnailAt < THUMBNAIL_MIN_INTERVAL_MS) {
    // Garde la vignette existante si déjà présente
    const existing = await projectRepository.loadThumbnailBlob(snap.id)
    if (existing) return undefined
  }
  try {
    const blob = await buildProjectThumbnailBlob(snap.stand)
    lastThumbnailAt = Date.now()
    return blob
  } catch (err) {
    console.warn('[persistence] thumbnail failed', err)
    return undefined
  }
}

/**
 * Régénère la vignette hub (capture scène si dispo, sinon rendu simplifié).
 * Appelé à la sauvegarde et après ouverture une fois la scène prête.
 */
export async function refreshProjectThumbnail(
  projectId?: string,
): Promise<boolean> {
  const snap = buildSnapshotFromStore()
  const id = projectId ?? snap.id
  if (!id || snap.id !== id) return false
  try {
    const blob = await buildProjectThumbnailBlob(snap.stand)
    await projectRepository.saveThumbnail(id, blob)
    lastThumbnailAt = Date.now()
    return true
  } catch (err) {
    console.warn('[persistence] refresh thumbnail failed', err)
    return false
  }
}

export async function saveCurrentProject(options?: {
  forceThumbnail?: boolean
}): Promise<void> {
  if (!hydrated) return
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  const snap = buildSnapshotFromStore()
  const assets = useEditorStore.getState().assets
  useEditorStore.getState().setPersistenceStatus('saving')
  saving = true
  dirtyWhileSaving = false
  try {
    // Active id en cache local avant upload assets (chemin Storage)
    await localKv.set(STORAGE_KEYS.activeProjectId, snap.id)
    const thumbnail = await resolveThumbnailForSave(snap, {
      force: options?.forceThumbnail,
    })
    await projectRepository.saveProject(
      snap,
      assets,
      thumbnail ? { thumbnail } : undefined,
    )
    // Miroir localStorage (structure, sans previews) — récupération rapide
    try {
      const file = await buildProjectFile(snap, assets, {
        includePreviews: false,
      })
      writeLocalAutosave(file)
    } catch (lsErr) {
      console.warn('[persistence] localStorage mirror failed', lsErr)
    }
    useEditorStore.getState().setPersistenceStatus('saved')
  } catch (err) {
    console.warn('[persistence] save failed', err)
    useEditorStore.getState().setPersistenceStatus('error')
  } finally {
    saving = false
    if (dirtyWhileSaving) {
      dirtyWhileSaving = false
      scheduleAutosave()
    }
  }
}

export function scheduleAutosave(): void {
  if (!hydrated) return
  if (saving) {
    dirtyWhileSaving = true
    return
  }
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    void saveCurrentProject()
  }, AUTOSAVE_MS)
}

export async function listSavedProjects(): Promise<ProjectMeta[]> {
  return projectRepository.listProjects()
}

export async function loadProjectIntoStore(id: string): Promise<boolean> {
  useAppLoading
    .getState()
    .begin(LOADING_IDS.projectOpen, 'project-open', 'Ouverture du projet…')
  useEditorStore.getState().setPersistenceStatus('loading')
  try {
    const loaded = await projectRepository.loadProject(id)
    if (!loaded) {
      useEditorStore.getState().setPersistenceStatus('error')
      return false
    }
    useEditorStore.getState().hydrateFromSnapshot(loaded.snapshot, loaded.assets)
    await localKv.set(STORAGE_KEYS.activeProjectId, id)
    // Vignette manquante → rendu simplifié immédiat ; capture 3D plus tard
    const existing = await projectRepository.loadThumbnailBlob(id)
    if (!existing) {
      try {
        const blob = await buildProjectThumbnailBlob(loaded.snapshot.stand)
        await projectRepository.saveThumbnail(id, blob)
      } catch (thumbErr) {
        console.warn('[persistence] thumbnail on open failed', thumbErr)
      }
    }
    useEditorStore.getState().setPersistenceStatus('saved')
    return true
  } finally {
    useAppLoading.getState().end(LOADING_IDS.projectOpen)
  }
}

/**
 * Après chargement scène : remplace une vignette simplifiée par une capture 3D.
 * No-op si WebGL pas prêt.
 */
export async function upgradeThumbnailFromScene(): Promise<boolean> {
  if (!hydrated || !canCaptureSceneThumbnail()) return false
  const id = useEditorStore.getState().projectId
  if (!id) return false
  return refreshProjectThumbnail(id)
}

export async function createNewProject(): Promise<void> {
  useAppLoading
    .getState()
    .begin(LOADING_IDS.projectCreate, 'project-create', 'Création du projet…')
  try {
    const id = newProjectId()
    const now = Date.now()
    clearLocalAutosave()
    useEditorStore.getState().resetToNewProject(id, now)
    await saveCurrentProject()
  } finally {
    useAppLoading.getState().end(LOADING_IDS.projectCreate)
  }
}

/** Export JSON téléchargeable (stand, items mur, mobilier, refs visuels). */
export async function exportProjectJsonFile(): Promise<void> {
  const snap = buildSnapshotFromStore()
  const assets = useEditorStore.getState().assets
  const file = await buildProjectFile(snap, assets, { includePreviews: true })
  const json = serializeProjectFile(file)
  downloadProjectJson(json, `${safeFilename(snap.name)}.stand.json`)
  await saveCurrentProject()
}

async function applyImportedProjectRaw(raw: string): Promise<void> {
  const file = parseProjectFile(raw)
  const snapshot = projectFileToSnapshot(file)
  // Nouvel id pour ne pas écraser silencieusement un projet IndexedDB
  snapshot.id = newProjectId()
  snapshot.updatedAt = Date.now()
  const assets = projectFileToAssets(file)
  useEditorStore.getState().hydrateFromSnapshot(snapshot, assets)
  await saveCurrentProject()
}

/** Import depuis un fichier `.json` / `.stand.json`. */
export async function importProjectJsonText(raw: string): Promise<void> {
  useAppLoading
    .getState()
    .begin(LOADING_IDS.projectImport, 'project-import', 'Import du projet…')
  try {
    await applyImportedProjectRaw(raw)
  } finally {
    useAppLoading.getState().end(LOADING_IDS.projectImport)
  }
}

export async function importProjectJsonFile(file: File): Promise<void> {
  useAppLoading
    .getState()
    .begin(
      LOADING_IDS.projectImport,
      'project-import',
      `Import — ${file.name || 'projet'}…`,
    )
  try {
    const raw = await file.text()
    await applyImportedProjectRaw(raw)
  } finally {
    useAppLoading.getState().end(LOADING_IDS.projectImport)
  }
}

/**
 * Au démarrage (hub) : merge index cloud/local, active l’autosave.
 * Ne crée pas de projet — le hub propose « Créer de zéro » / ouvrir un récent.
 */
export async function hydrateEditor(): Promise<void> {
  useAppLoading
    .getState()
    .begin(LOADING_IDS.hydrate, 'hydrate', 'Préparation…')
  useEditorStore.getState().setPersistenceStatus('loading')
  try {
    // Merge index cloud → local si hybrid
    try {
      const remoteIndex = await storage.get<string[]>(STORAGE_KEYS.projectIndex)
      if (remoteIndex?.length) {
        const localIndex =
          (await localKv.get<string[]>(STORAGE_KEYS.projectIndex)) ?? []
        const merged = [...new Set([...localIndex, ...remoteIndex])]
        await localKv.set(STORAGE_KEYS.projectIndex, merged)
      }
    } catch {
      /* offline */
    }

    // Précharge le projet actif en mémoire (reprise rapide depuis le hub)
    const activeId =
      (await localKv.get<string>(STORAGE_KEYS.activeProjectId)) ??
      (await projectRepository.getActiveProjectId())

    if (activeId) {
      await loadProjectIntoStore(activeId)
    } else {
      useEditorStore.getState().setPersistenceStatus('idle')
    }
    hydrated = true
  } catch (err) {
    console.warn('[persistence] hydrate failed, session volatile', err)
    hydrated = true
    useEditorStore.getState().setPersistenceStatus('error')
  } finally {
    useAppLoading.getState().end(LOADING_IDS.hydrate)
  }
}

/** Supprime un projet (hub). */
export async function deleteSavedProject(id: string): Promise<void> {
  await projectRepository.deleteProject(id)
  const current = useEditorStore.getState().projectId
  if (current === id) {
    clearLocalAutosave()
    useEditorStore.getState().setPersistenceStatus('idle')
  }
}

export function startPersistence(): () => void {
  const unsub = useEditorStore.subscribe((state, prev) => {
    if (!hydrated) return
    // Ignore pure UI selection / hover / status
    if (
      state.stand === prev.stand &&
      state.assets === prev.assets &&
      state.areaM2 === prev.areaM2 &&
      state.openCorner === prev.openCorner &&
      state.selectedPresetId === prev.selectedPresetId &&
      state.projectName === prev.projectName &&
      state.showUpperStructure === prev.showUpperStructure &&
      state.showBleedOverlay === prev.showBleedOverlay &&
      state.cameraMode === prev.cameraMode
    ) {
      return
    }
    if (!saving) {
      useEditorStore.getState().setPersistenceStatus('idle')
    }
    scheduleAutosave()
  })

  const flushIfPending = () => {
    if (!hydrated) return
    if (saveTimer || dirtyWhileSaving) {
      void saveCurrentProject()
    }
  }
  const onVis = () => {
    if (document.visibilityState === 'hidden') flushIfPending()
  }
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('beforeunload', flushIfPending)

  return () => {
    unsub()
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('beforeunload', flushIfPending)
    if (saveTimer) clearTimeout(saveTimer)
  }
}

export type { VisualAsset, OpenCorner }
