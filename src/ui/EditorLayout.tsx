import { useCallback, useEffect, useState } from 'react'
import { StandScene } from '@/scene/StandScene'
import { sceneBridge } from '@/scene/CameraBridge'
import { ASSET_DRAG_MIME } from '@/lib/assetDrag'
import { ensureVisualAsset, isAcceptedVisual } from '@/lib/assets'
import { hitWallAtClient } from '@/lib/dropOnWall'
import { useEditorStore } from '@/store/editorStore'
import { InspectorPanel } from './InspectorPanel'
import { LibraryPanel } from './LibraryPanel'
import { Toolbar } from './Toolbar'

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  )
}

export function EditorLayout() {
  const ensureAsset = useEditorStore((s) => s.ensureAsset)
  const dropAssetOnWall = useEditorStore((s) => s.dropAssetOnWall)
  const [dragDepth, setDragDepth] = useState(0)
  const [dropHint, setDropHint] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      if (isTypingTarget(e.target)) return
      const { selectedZone } = useEditorStore.getState()
      if (!selectedZone) return
      e.preventDefault()
      useEditorStore.getState().removeSelectedZone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const onDropFiles = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setDragDepth(0)

      // Drag depuis la bibliothèque Visuels → réutilise l’id, pas de réimport
      const existingId = e.dataTransfer.getData(ASSET_DRAG_MIME)
      if (existingId && useEditorStore.getState().assets[existingId]) {
        const { camera, canvas } = sceneBridge
        const hit =
          camera && canvas
            ? hitWallAtClient(e.clientX, e.clientY, canvas, camera)
            : null
        if (hit) {
          dropAssetOnWall(hit.wallId, existingId, hit.localY, hit.localZ)
          setDropHint('Visuel posé sur le mur')
        } else {
          setDropHint('Vise un mur pour poser le visuel')
        }
        window.setTimeout(() => setDropHint(null), 2400)
        return
      }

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
        const currentAssets = useEditorStore.getState().assets
        for (const file of files) {
          const { asset, created } = await ensureVisualAsset(file, currentAssets)
          const stored = ensureAsset(asset)
          // Met à jour le snapshot local pour les drops multi-fichiers
          if (created) currentAssets[stored.id] = stored
          if (hit) {
            dropAssetOnWall(hit.wallId, stored.id, hit.localY, hit.localZ)
            setDropHint(
              created ? 'Visuel importé et posé' : 'Visuel posé (déjà en bibliothèque)',
            )
          } else {
            setDropHint(
              created
                ? 'Importé — sélectionne une zone ou dépose sur un mur'
                : 'Déjà en bibliothèque — dépose sur un mur',
            )
          }
        }
      } catch (err) {
        setDropHint(err instanceof Error ? err.message : 'Import impossible')
      }
      window.setTimeout(() => setDropHint(null), 2400)
    },
    [dropAssetOnWall, ensureAsset],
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
