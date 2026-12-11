import { useEffect, useState } from 'react'
import { EditorLayout } from '@/ui/EditorLayout'
import { hydrateEditor, startPersistence } from '@/lib/persistence'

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

  return <EditorLayout />
}
