import { useEffect, useRef } from 'react'
import { LOADING_IDS, useAppLoading } from '@/lib/appLoading'
import {
  projectNeedsSceneThumbnail,
  upgradeThumbnailFromScene,
} from '@/lib/persistence'
import { canCaptureSceneThumbnail } from '@/lib/projectThumbnail'
import { useEditorStore } from '@/store/editorStore'

function sceneStillLoading(): boolean {
  const entries = useAppLoading.getState().entries
  return Boolean(
    entries[LOADING_IDS.scene] ||
      entries[LOADING_IDS.glb] ||
      Object.values(entries).some((e) => e.kind === 'scene' || e.kind === 'glb'),
  )
}

/**
 * Dès que la scène WebGL est peinte : capture JPEG réelle (vue ¾) pour le hub.
 * Écrase les anciennes vignettes schéma ; jamais de fallback 2D.
 */
export function ThumbnailCaptureSync() {
  const projectId = useEditorStore((s) => s.projectId)
  const doneFor = useRef<string | null>(null)

  useEffect(() => {
    if (!projectId) return
    if (doneFor.current === projectId) return

    let cancelled = false
    let attempts = 0
    const maxAttempts = 80
    let timer: number | undefined

    const tick = async () => {
      if (cancelled) return
      attempts += 1
      if (!canCaptureSceneThumbnail() || sceneStillLoading()) {
        if (attempts < maxAttempts) {
          timer = window.setTimeout(() => {
            void tick()
          }, 350)
        }
        return
      }

      // Laisser quelques frames peindre (textures PBR / meubles)
      await new Promise<void>((r) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            window.setTimeout(r, 400)
          })
        })
      })
      if (cancelled) return

      const needs = await projectNeedsSceneThumbnail(projectId)
      const ok = await upgradeThumbnailFromScene()
      if (ok) {
        doneFor.current = projectId
        return
      }
      if (!needs && attempts >= 8) {
        doneFor.current = projectId
        return
      }
      if (attempts < maxAttempts) {
        timer = window.setTimeout(() => {
          void tick()
        }, 450)
      }
    }

    timer = window.setTimeout(() => {
      void tick()
    }, 600)

    return () => {
      cancelled = true
      if (timer != null) window.clearTimeout(timer)
    }
  }, [projectId])

  return null
}
