import type { VisualAsset } from '@/lib/assets'
import type { ProjectMeta, ProjectSnapshot } from '@/lib/projectTypes'
import { projectRepository } from '@/lib/projectRepository'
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
    showGrid: s.showGrid,
    showAxes: s.showAxes,
    showUpperStructure: s.showUpperStructure,
    showBleedOverlay: s.showBleedOverlay,
    cameraMode: s.cameraMode,
  }
}

export async function saveCurrentProject(): Promise<void> {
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
    await projectRepository.saveProject(snap, assets)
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
  useEditorStore.getState().setPersistenceStatus('loading')
  const loaded = await projectRepository.loadProject(id)
  if (!loaded) {
    useEditorStore.getState().setPersistenceStatus('error')
    return false
  }
  useEditorStore.getState().hydrateFromSnapshot(loaded.snapshot, loaded.assets)
  await localKv.set(STORAGE_KEYS.activeProjectId, id)
  useEditorStore.getState().setPersistenceStatus('saved')
  return true
}

export async function createNewProject(): Promise<void> {
  const id = newProjectId()
  const now = Date.now()
  clearLocalAutosave()
  useEditorStore.getState().resetToNewProject(id, now)
  await saveCurrentProject()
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

/** Import depuis un fichier `.json` / `.stand.json`. */
export async function importProjectJsonText(raw: string): Promise<void> {
  const file = parseProjectFile(raw)
  const snapshot = projectFileToSnapshot(file)
  // Nouvel id pour ne pas écraser silencieusement un projet IndexedDB
  snapshot.id = newProjectId()
  snapshot.updatedAt = Date.now()
  const assets = projectFileToAssets(file)
  useEditorStore.getState().hydrateFromSnapshot(snapshot, assets)
  await saveCurrentProject()
}

export async function importProjectJsonFile(file: File): Promise<void> {
  const raw = await file.text()
  await importProjectJsonText(raw)
}

/**
 * Au démarrage : restaure le projet actif (IDB puis cloud), sinon crée un projet.
 */
export async function hydrateEditor(): Promise<void> {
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

    const activeId =
      (await localKv.get<string>(STORAGE_KEYS.activeProjectId)) ??
      (await projectRepository.getActiveProjectId())

    if (activeId) {
      const ok = await loadProjectIntoStore(activeId)
      if (ok) {
        hydrated = true
        return
      }
    }

    const projects = await projectRepository.listProjects()
    if (projects[0]) {
      const ok = await loadProjectIntoStore(projects[0].id)
      if (ok) {
        hydrated = true
        return
      }
    }

    // Premier lancement
    const id = newProjectId()
    const now = Date.now()
    useEditorStore.getState().resetToNewProject(id, now)
    hydrated = true
    await saveCurrentProject()
  } catch (err) {
    console.warn('[persistence] hydrate failed, session volatile', err)
    const id = newProjectId()
    useEditorStore.getState().resetToNewProject(id, Date.now())
    hydrated = true
    useEditorStore.getState().setPersistenceStatus('error')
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
      state.showGrid === prev.showGrid &&
      state.showAxes === prev.showAxes &&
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
