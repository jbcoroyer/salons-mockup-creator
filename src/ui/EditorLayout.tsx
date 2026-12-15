import { useCallback, useEffect, useState } from 'react'
import { StandScene } from '@/scene/StandScene'
import { sceneBridge } from '@/scene/CameraBridge'
import {
  ASSET_DRAG_MIME,
  ELEMENT_DRAG_MIME,
  FURNITURE_DRAG_MIME,
  LIGHT_DRAG_MIME,
} from '@/lib/assetDrag'
import { isAcceptedVisual } from '@/lib/assets'
import { hitFloorAtClient } from '@/lib/dropOnFloor'
import { hitWallAtClient } from '@/lib/dropOnWall'
import { placeFurnitureOnFloor } from '@/lib/placeFurniture'
import { runVisualImport } from '@/lib/runVisualImport'
import { useEditorStore } from '@/store/editorStore'
import { ImportProgressModal } from './ImportProgressModal'
import { InspectorPanel } from './InspectorPanel'
import { LibraryPanel } from './LibraryPanel'
import { SceneLoadingSync } from './SceneLoadingSync'
import { ThumbnailCaptureSync } from './ThumbnailCaptureSync'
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

type Props = {
  /** Retour hub projets (Accueil). */
  onBackToHub?: () => void
}

export function EditorLayout({ onBackToHub }: Props) {
  const dropAssetOnWall = useEditorStore((s) => s.dropAssetOnWall)
  const [dragDepth, setDragDepth] = useState(0)
  const [dropHint, setDropHint] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      const store = useEditorStore.getState()

      // Cmd/Ctrl+D — dupliquer objet / mobilier / lumière
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        if (store.selectedLightId) {
          e.preventDefault()
          store.duplicateSelectedLight()
          return
        }
        if (store.selectedFurnitureId) {
          e.preventDefault()
          store.duplicateSelectedFurniture()
          return
        }
        if (store.selectedItemId) {
          e.preventDefault()
          store.duplicateSelectedItem()
        }
        return
      }

      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      if (store.selectedLightId) {
        e.preventDefault()
        store.removeSelectedLight()
        return
      }
      if (store.selectedFurnitureId) {
        e.preventDefault()
        store.removeSelectedFurniture()
        return
      }
      if (store.selectedItemId) {
        e.preventDefault()
        store.removeSelectedItem()
        return
      }
      if (!store.selectedZone) return
      e.preventDefault()
      store.removeSelectedZone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const dropElementOnWall = useEditorStore((s) => s.dropElementOnWall)
  const dropLightInStand = useEditorStore((s) => s.dropLightInStand)

  const onDropFiles = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setDragDepth(0)

      // Drag lumière catalogue → volume (hit sol pour XZ)
      const lightId = e.dataTransfer.getData(LIGHT_DRAG_MIME)
      if (lightId) {
        const { camera, canvas } = sceneBridge
        const hit =
          camera && canvas
            ? hitFloorAtClient(e.clientX, e.clientY, canvas, camera)
            : null
        if (hit) {
          dropLightInStand(lightId, hit.x, hit.z)
          setDropHint('Lumière placée')
        } else {
          setDropHint('Vise le sol du stand')
        }
        window.setTimeout(() => setDropHint(null), 2400)
        return
      }

      // Drag mobilier catalogue → sol (overlay pendant GLB / mesh)
      const furnitureId = e.dataTransfer.getData(FURNITURE_DRAG_MIME)
      if (furnitureId) {
        const { camera, canvas } = sceneBridge
        const hit =
          camera && canvas
            ? hitFloorAtClient(e.clientX, e.clientY, canvas, camera)
            : null
        if (hit) {
          try {
            await placeFurnitureOnFloor(furnitureId, hit.x, hit.z)
            setDropHint('Mobilier posé au sol')
          } catch (err) {
            setDropHint(
              err instanceof Error ? err.message : 'Placement impossible',
            )
          }
        } else {
          setDropHint('Vise le sol du stand')
        }
        window.setTimeout(() => setDropHint(null), 2400)
        return
      }

      // Drag élément catalogue → mur
      const catalogId = e.dataTransfer.getData(ELEMENT_DRAG_MIME)
      if (catalogId) {
        const { camera, canvas } = sceneBridge
        const hit =
          camera && canvas
            ? hitWallAtClient(e.clientX, e.clientY, canvas, camera)
            : null
        if (hit) {
          dropElementOnWall(hit.wallId, catalogId, hit.localY, hit.localZ)
          setDropHint('Objet accroché au mur')
        } else {
          setDropHint('Vise un mur pour accrocher l’objet')
        }
        window.setTimeout(() => setDropHint(null), 2400)
        return
      }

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
        let lastCreated = false
        await runVisualImport(files, ({ asset, created }) => {
          lastCreated = created
          if (hit) {
            dropAssetOnWall(hit.wallId, asset.id, hit.localY, hit.localZ)
          }
        })
        if (hit) {
          setDropHint(
            lastCreated
              ? 'Visuel importé et posé'
              : 'Visuel posé (déjà en bibliothèque)',
          )
        } else {
          setDropHint(
            lastCreated
              ? 'Importé — sélectionne une zone ou dépose sur un mur'
              : 'Déjà en bibliothèque — dépose sur un mur',
          )
        }
      } catch (err) {
        setDropHint(err instanceof Error ? err.message : 'Import impossible')
      }
      window.setTimeout(() => setDropHint(null), 2400)
    },
    [dropAssetOnWall, dropElementOnWall, dropLightInStand],
  )

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-app)]">
      <Toolbar onBackToHub={onBackToHub} />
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
              <div className="rounded-[var(--radius-lg)] bg-[var(--bg-panel-elevated)] px-6 py-4 text-center shadow-[var(--shadow-card)]">
                <p className="text-[15px] font-semibold text-[var(--accent-text)]">
                  Dépose sur un mur
                </p>
                <p className="mt-1 text-[12px] text-[var(--text-muted)]">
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
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-[var(--radius-pill)] bg-[var(--bg-panel-elevated)]/95 px-3.5 py-2 text-[11px] font-medium text-[var(--text-muted)] shadow-[var(--shadow-card)] backdrop-blur-sm">
            Orbit · Clic objet → flèches · Glisse un visuel · 1 u = 1 cm
          </div>
        </main>
        <InspectorPanel />
      </div>
      <SceneLoadingSync />
      <ThumbnailCaptureSync />
      <ImportProgressModal />
    </div>
  )
}
