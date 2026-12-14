import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { EditorLayout } from '@/ui/EditorLayout'
import { hydrateEditor, startPersistence } from '@/lib/persistence'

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
