import { useCallback, useState } from 'react'
import { StandScene } from '@/scene'
import { sceneBridge } from '@/scene/CameraBridge'
import { isAcceptedVisual, loadVisualAsset } from '@/lib/assets'
import { hitWallAtClient } from '@/lib/dropOnWall'
import { useEditorStore } from '@/store/editorStore'
import { InspectorPanel } from './InspectorPanel'
import { LibraryPanel } from './LibraryPanel'
import { Toolbar } from './Toolbar'

export function EditorLayout() {
  const addAsset = useEditorStore((s) => s.addAsset)
  const dropAssetOnWall = useEditorStore((s) => s.dropAssetOnWall)
  const [dragDepth, setDragDepth] = useState(0)
  const [dropHint, setDropHint] = useState<string | null>(null)

  const onDropFiles = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setDragDepth(0)
      const files = [...e.dataTransfer.files].filter(isAcceptedVisual)
      if (files.length === 0) {
        setDropHint('PNG, JPG ou PDF uniquement')
        window.setTimeout(() => setDropHint(null), 2200)
        return
      }

      const { camera, canvas } = sceneBridge
      const hit =
        camera && canvas
          ? hitWallAtClient(e.clientX, e.clientY, canvas, camera)
          : null

      try {
        for (const file of files) {
          const asset = await loadVisualAsset(file)
          addAsset(asset)
          if (hit) {
            dropAssetOnWall(hit.wallId, asset.id, hit.localY, hit.localZ)
            setDropHint('Visuel posé sur le mur')
          } else {
            setDropHint('Importé — sélectionne une zone ou dépose sur un mur')
          }
        }
      } catch (err) {
        setDropHint(err instanceof Error ? err.message : 'Import impossible')
      }
      window.setTimeout(() => setDropHint(null), 2400)
    },
    [addAsset, dropAssetOnWall],
  )

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-app)]">
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <LibraryPanel />
        <main
          className="relative min-w-0 flex-1 bg-[var(--hall)]"
          onDragEnter={(e) => {
            e.preventDefault()
            setDragDepth((d) => d + 1)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragDepth((d) => Math.max(0, d - 1))
          }}
          onDragOver={(e) => {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
          }}
          onDrop={(e) => {
            void onDropFiles(e)
          }}
        >
          <StandScene />
          {dragDepth > 0 ? (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[var(--accent)]/10 backdrop-blur-[1px]">
              <div className="rounded-2xl bg-[var(--bg-panel)] px-6 py-4 text-center shadow-[var(--shadow-card)]">
                <p className="text-sm font-semibold text-[var(--accent-text)]">
                  Dépose sur un mur
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  PNG · JPG · PDF (1ʳᵉ page)
                </p>
              </div>
            </div>
          ) : null}
          {dropHint ? (
            <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-lg bg-[var(--bg-panel)] px-3 py-2 text-xs text-[var(--text)] shadow-[var(--shadow-card)]">
              {dropHint}
            </div>
          ) : null}
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[var(--bg-panel)]/95 px-3 py-1.5 text-[11px] text-[var(--text-muted)] shadow-[var(--shadow-soft)]">
            Orbit · Clic mur/zone · Glisse un visuel · 1 u = 1 cm
          </div>
        </main>
        <InspectorPanel />
      </div>
    </div>
  )
}
