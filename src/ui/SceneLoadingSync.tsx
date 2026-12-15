import { useProgress } from '@react-three/drei'
import { useEffect } from 'react'
import { LOADING_IDS, useAppLoading } from '@/lib/appLoading'

function shortAssetName(item: string): string | null {
  if (!item) return null
  try {
    const path = item.includes('://') ? new URL(item).pathname : item
    const base = path.split('/').filter(Boolean).pop()
    return base ?? null
  } catch {
    return null
  }
}

/**
 * Relie le LoadingManager Three (GLB / textures) à la barre globale.
 * Placement meuble : `placeFurnitureOnFloor` + Suspense fallback gèrent `glb`.
 */
export function SceneLoadingSync() {
  const active = useProgress((s) => s.active)
  const progress = useProgress((s) => s.progress)
  const item = useProgress((s) => s.item)
  const loaded = useProgress((s) => s.loaded)
  const total = useProgress((s) => s.total)

  useEffect(() => {
    const api = useAppLoading.getState()
    if (!active) {
      api.end(LOADING_IDS.scene)
      return
    }

    const name = shortAssetName(item)
    const isFurniture =
      item.includes('/furniture/') || item.includes('models/furniture')
    const label =
      name && total > 0
        ? isFurniture
          ? `Chargement meuble — ${name} (${loaded}/${total})`
          : `Chargement 3D — ${name} (${loaded}/${total})`
        : total > 0
          ? `Chargement de la scène… (${loaded}/${total})`
          : 'Chargement de la scène…'

    const pct = Math.min(99, Math.max(0, Math.round(progress)))
    // Si un placement meuble a déjà ouvert `glb`, on enrichit son % / label
    if (isFurniture && api.entries[LOADING_IDS.glb]) {
      api.update(LOADING_IDS.glb, { label, percent: pct })
      api.end(LOADING_IDS.scene)
      return
    }

    if (api.entries[LOADING_IDS.scene]) {
      api.update(LOADING_IDS.scene, { label, percent: pct, kind: 'scene' })
    } else {
      api.begin(LOADING_IDS.scene, 'scene', label, pct)
    }
  }, [active, progress, item, loaded, total])

  useEffect(() => {
    return () => {
      useAppLoading.getState().end(LOADING_IDS.scene)
    }
  }, [])

  return null
}
