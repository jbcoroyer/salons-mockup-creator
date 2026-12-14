import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { EditorLayout } from '@/ui/EditorLayout'
import { hydrateEditor, startPersistence } from '@/lib/persistence'
import { useEditorStore } from '@/store/editorStore'

/** Seed scène démo look BF — `?demoFurniture=1` (captures / QA). */
function seedDemoFurnitureIfRequested() {
  if (typeof window === 'undefined') return
  if (!new URLSearchParams(window.location.search).has('demoFurniture')) return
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
            className="btn-ghost text-sm"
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

  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    void (async () => {
      await hydrateEditor()
      if (cancelled) return
      seedDemoFurnitureIfRequested()
      stop = startPersistence()
      setReady(true)
    })()
    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  if (!ready) {
    return (
      <div className="flex h-full items-center justify-center bg-[var(--bg-app)] text-sm text-[var(--text-muted)]">
        Chargement du projet…
      </div>
    )
  }

  return (
    <AppErrorBoundary>
      <EditorLayout />
    </AppErrorBoundary>
  )
}
