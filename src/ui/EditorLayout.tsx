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
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-[var(--bg-panel)]/90 px-2.5 py-1 text-[10px] text-[var(--text-muted)] shadow-[var(--shadow-soft)]">
            1 unité = 1 cm · grille 100 cm · orbit : clic-glisser
          </div>
        </main>
        <InspectorPanel />
      </div>
    </div>
  )
}
