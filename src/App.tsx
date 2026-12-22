import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { EditorLayout } from '@/ui/EditorLayout'
import { HomeHub } from '@/ui/HomeHub'
import { LoadingBar } from '@/ui/LoadingBar'
import { PlanBookletScreen } from '@/ui/PlanBookletScreen'
import { useAppLoading } from '@/lib/appLoading'
import {
  hydrateEditor,
  saveCurrentProject,
  startPersistence,
  upgradeThumbnailFromScene,
} from '@/lib/persistence'
import { useEditorStore } from '@/store/editorStore'

type AppView = 'hub' | 'editor' | 'carnet'

/** Seed scène démo look BF — `?demoFurniture=1` (captures / QA). */
function seedDemoFurnitureIfRequested() {
  if (typeof window === 'undefined') return
  const q = new URLSearchParams(window.location.search)
  if (q.has('demoCahe')) return
  if (!q.has('demoFurniture')) return
  const store = useEditorStore.getState()
  if ((store.stand.furniture ?? []).length > 0) return
  /** Dotation forfaitaire 9 m² + options catalogue guide (formes BF). */
  const drops: [string, number, number, number?][] = [
    ['counter-vitrine-led', -180, 80, 90],
    ['table-round-80', -40, -20],
    ['chair-white', -70, 25, 200],
    ['chair-white', -10, 25, 160],
    ['chair-white', -40, -55, 20],
    ['stool-high', -180, 20, 90],
    ['waste-bin', 160, 90],
    ['armchair-white', 90, 50, 200],
    ['table-low-55', 90, 0],
    ['storage-100', 160, -40, 0],
    ['brochure-rack-150', 200, 40],
  ]
  for (const [id, x, z, rot] of drops) {
    store.dropFurnitureOnFloor(id, x, z)
    if (rot != null) {
      const last = useEditorStore.getState().selectedFurnitureId
      if (last) {
        useEditorStore.getState().updateSelectedFurniture({ rotationY: rot })
      }
    }
  }
}

/** Cas test CAHE 0419-1 — `?demoCahe=1` (entrée directe éditeur). */
function seedDemoCaheIfRequested() {
  if (typeof window === 'undefined') return
  if (!new URLSearchParams(window.location.search).has('demoCahe')) return
  const store = useEditorStore.getState()
  if (store.stand.number === '0419-1' && store.selectedPresetId === 'cahe-2026') {
    return
  }
  store.loadCahe0419CaseTest(store.projectId, store.projectCreatedAt)
}

/**
 * QA / screenshots : `?demoLoading=project|scene|hydrate` force l’indicateur.
 * Ne remplace pas les vrais chargements — utile pour captures media/.
 */
function useDemoLoadingBar() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    const demo = new URLSearchParams(window.location.search).get('demoLoading')
    if (!demo) return
    const api = useAppLoading.getState()
    if (demo === 'project') {
      api.begin(
        'demo-loading',
        'project-open',
        'Ouverture du projet…',
        42,
      )
    } else if (demo === 'scene') {
      api.begin(
        'demo-loading',
        'scene',
        'Chargement 3D — hall.glb (2/5)',
        67,
      )
    } else {
      api.begin('demo-loading', 'hydrate', 'Préparation…')
    }
    return () => {
      api.end('demo-loading')
    }
  }, [])
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppErrorBoundary]', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 bg-[var(--bg-app)] px-6 text-center">
          <p className="text-sm font-medium text-[var(--danger)]">
            Erreur d’affichage
          </p>
          <p className="max-w-md text-xs text-[var(--text-muted)]">
            {this.state.error.message}
          </p>
          <button
            type="button"
            className="btn btn-tonal"
            onClick={() => this.setState({ error: null })}
          >
            Réessayer
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [view, setView] = useState<AppView>(() => {
    if (typeof window === 'undefined') return 'hub'
    const q = new URLSearchParams(window.location.search)
    // QA / captures : entrée directe éditeur
    if (q.has('editor') || q.has('demoFurniture') || q.has('demoCahe')) {
      return 'editor'
    }
    if (q.has('carnet')) {
      return 'carnet'
    }
    return 'hub'
  })

  useDemoLoadingBar()

  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    void (async () => {
      await hydrateEditor()
      if (cancelled) return
      if (view === 'editor') {
        seedDemoCaheIfRequested()
        seedDemoFurnitureIfRequested()
      }
      stop = startPersistence()
      setReady(true)
    })()
    return () => {
      cancelled = true
      stop?.()
    }
    // hydrate once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <LoadingBar />
      {!ready ? (
        <div
          className="flex h-full items-center justify-center bg-[var(--bg-app)]"
          aria-hidden={true}
        />
      ) : (
        <AppErrorBoundary>
          {view === 'hub' ? (
            <HomeHub
              onOpenEditor={() => {
                seedDemoCaheIfRequested()
                seedDemoFurnitureIfRequested()
                setView('editor')
              }}
              onOpenPlanBooklet={() => setView('carnet')}
            />
          ) : view === 'carnet' ? (
            <PlanBookletScreen onBackToHub={() => setView('hub')} />
          ) : (
            <EditorLayout
              onBackToHub={() => {
                void (async () => {
                  // Capture WebGL tant que la scène est encore montée
                  await upgradeThumbnailFromScene()
                  await saveCurrentProject({ forceThumbnail: true })
                  setView('hub')
                })()
              }}
            />
          )}
        </AppErrorBoundary>
      )}
    </>
  )
}
