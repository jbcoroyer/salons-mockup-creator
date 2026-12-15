import { useEffect, useRef } from 'react'
import { upgradeThumbnailFromScene } from '@/lib/persistence'
import { canCaptureSceneThumbnail } from '@/lib/projectThumbnail'
import { useEditorStore } from '@/store/editorStore'

/**
 * Une fois la scène WebGL prête, remplace la vignette simplifiée
 * par une capture du stand (hub projets).
 */
export function ThumbnailCaptureSync() {
  const projectId = useEditorStore((s) => s.projectId)
  const standSig = useEditorStore(
    (s) =>
      `${s.stand.widthAxis}x${s.stand.depthAxis}:${s.openCorner}:${s.stand.walls.length}:${(s.stand.furniture ?? []).length}`,
  )
  const doneFor = useRef<string | null>(null)

  useEffect(() => {
    if (!projectId) return
    const key = `${projectId}:${standSig}`
    if (doneFor.current === key) return

    let cancelled = false
    let attempts = 0
    const maxAttempts = 40

    const tick = () => {
      if (cancelled) return
      attempts += 1
      if (!canCaptureSceneThumbnail()) {
        if (attempts < maxAttempts) {
          window.setTimeout(tick, 250)
        }
        return
      }
      // Laisse un frame de rendu
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          if (cancelled) return
          void upgradeThumbnailFromScene().then((ok) => {
            if (ok) doneFor.current = key
          })
        }, 120)
      })
    }

    const t = window.setTimeout(tick, 400)
    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [projectId, standSig])

  return null
}
