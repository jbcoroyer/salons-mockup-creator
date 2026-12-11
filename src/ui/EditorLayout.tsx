import { StandScene } from '@/scene'
import { InspectorPanel } from './InspectorPanel'
import { LibraryPanel } from './LibraryPanel'
import { Toolbar } from './Toolbar'

export function EditorLayout() {
  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-app)]">
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <LibraryPanel />
        <main className="relative min-w-0 flex-1 bg-[var(--hall)]">
          <StandScene />
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[var(--bg-panel)]/95 px-3 py-1.5 text-[11px] text-[var(--text-muted)] shadow-[var(--shadow-soft)]">
            Orbit : glisser · Clic mur : éditer · 1 u = 1 cm
          </div>
        </main>
        <InspectorPanel />
      </div>
    </div>
  )
}
