import { useGLTF, useProgress } from '@react-three/drei'
import {
  furnitureModelUrl,
  getCatalogFurniture,
} from '@/catalog/furniture'
import { LOADING_IDS, useAppLoading } from '@/lib/appLoading'
import { usesBfProceduralMesh } from '@/scene/BfFurnitureMeshes'
import { useEditorStore } from '@/store/editorStore'

function nextFrame(cb: () => void): void {
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => cb())
    return
  }
  setTimeout(cb, 0)
}

/** Laisse React peindre l’overlay avant un travail sync (clone GLB / mesh BF). */
export function yieldToPaint(): Promise<void> {
  return new Promise((resolve) => {
    nextFrame(() => {
      nextFrame(() => resolve())
    })
  })
}

/**
 * Attend la fin du LoadingManager.
 * Grace courte si aucun load ne démarre (GLB déjà en cache).
 */
export function waitUntilProgressIdle(
  timeoutMs = 12_000,
  graceMs = 150,
): Promise<void> {
  return new Promise((resolve) => {
    let settled = false
    let sawActive = useProgress.getState().active

    const finish = () => {
      if (settled) return
      settled = true
      unsub()
      clearTimeout(timer)
      clearTimeout(grace)
      resolve()
    }

    const unsub = useProgress.subscribe((s) => {
      if (s.active) {
        sawActive = true
        return
      }
      if (sawActive) finish()
    })

    const grace = setTimeout(() => {
      if (!useProgress.getState().active) finish()
    }, graceMs)

    const timer = setTimeout(finish, timeoutMs)
  })
}

/**
 * Précharge le GLB catalogue (si applicable) et signale l’indicateur.
 * Appelé au drag-start pour anticiper le drop.
 */
export function preloadFurnitureModel(catalogId: string): void {
  const cat = getCatalogFurniture(catalogId)
  if (!cat || usesBfProceduralMesh(cat)) return
  const url = furnitureModelUrl(cat)
  if (!url) return
  useAppLoading
    .getState()
    .begin(LOADING_IDS.glb, 'glb', `Préchargement — ${cat.label}…`)
  useGLTF.preload(url)
  void waitUntilProgressIdle(8_000).then(() => {
    useAppLoading.getState().end(LOADING_IDS.glb)
  })
}

/**
 * Pose un meuble avec feedback visible : overlay → paint → preload → drop.
 * Couvre GLB catalogue et meshes BF (clone / géométrie sync).
 */
export async function placeFurnitureOnFloor(
  catalogId: string,
  x: number,
  z: number,
): Promise<void> {
  const cat = getCatalogFurniture(catalogId)
  const label = cat ? `Ajout — ${cat.label}…` : 'Ajout du meuble…'
  const api = useAppLoading.getState()
  api.begin(LOADING_IDS.glb, 'glb', label)

  try {
    await yieldToPaint()

    if (cat && !usesBfProceduralMesh(cat)) {
      const url = furnitureModelUrl(cat)
      if (url) {
        useGLTF.preload(url)
        await waitUntilProgressIdle(12_000)
        await yieldToPaint()
      }
    }

    useEditorStore.getState().dropFurnitureOnFloor(catalogId, x, z)
    // Laisser le premier rendu / clone mesh peindre derrière l’overlay
    await yieldToPaint()
    await new Promise<void>((r) => setTimeout(r, 40))
  } finally {
    api.end(LOADING_IDS.glb)
  }
}
