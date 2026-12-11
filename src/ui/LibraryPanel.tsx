import {
  Image,
  LayoutGrid,
  Sofa,
  SquareStack,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useEditorStore, type LibraryTab } from '@/store/editorStore'
import { StandSetupPanel } from './StandSetupPanel'
import { VisualsPanel } from './VisualsPanel'

const TABS: { id: LibraryTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'structure', label: 'Stand', icon: SquareStack },
  { id: 'visuals', label: 'Visuels', icon: Image },
  { id: 'elements', label: 'Objets', icon: LayoutGrid },
  { id: 'furniture', label: 'Mobilier', icon: Sofa },
]

export function LibraryPanel() {
  const activeLibraryTab = useEditorStore((s) => s.activeLibraryTab)
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab)

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-panel)]">
      <div className="grid grid-cols-4 border-b border-[var(--border)]">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeLibraryTab === id
          return (
            <button
              key={id}
              type="button"
              title={label}
              onClick={() => setLibraryTab(id)}
              className={[
                'flex flex-col items-center gap-1 px-1 py-3 text-[10px] transition-colors',
                active
                  ? 'bg-[var(--bg-panel-elevated)] text-[var(--accent-text)] shadow-[var(--shadow-soft)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" aria-hidden />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-auto p-4">
        {activeLibraryTab === 'structure' ? (
          <StandSetupPanel />
        ) : activeLibraryTab === 'visuals' ? (
          <VisualsPanel />
        ) : (
          <Placeholder>
            {activeLibraryTab === 'elements' &&
              'Bientôt : cadres, caissons, écrans…'}
            {activeLibraryTab === 'furniture' &&
              'Bientôt : tables, chaises, comptoirs…'}
          </Placeholder>
        )}
      </div>
    </aside>
  )
}

function Placeholder({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-app)] px-3 py-10 text-center text-sm leading-relaxed text-[var(--text-muted)]">
      {children}
    </div>
  )
}
