import {
  Image,
  LayoutGrid,
  Sofa,
  SquareStack,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useEditorStore, type LibraryTab } from '@/store/editorStore'
import { StandSetupPanel } from './StandSetupPanel'

const TABS: { id: LibraryTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'structure', label: 'Structure', icon: SquareStack },
  { id: 'visuals', label: 'Visuels', icon: Image },
  { id: 'elements', label: 'Éléments', icon: LayoutGrid },
  { id: 'furniture', label: 'Mobilier', icon: Sofa },
]

export function LibraryPanel() {
  const activeLibraryTab = useEditorStore((s) => s.activeLibraryTab)
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab)

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-panel)]">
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
                'flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] transition-colors',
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

      <div className="flex flex-1 flex-col gap-3 overflow-auto p-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Bibliothèque
        </h2>
        {activeLibraryTab === 'structure' ? (
          <StandSetupPanel />
        ) : (
          <Placeholder>
            {activeLibraryTab === 'visuals' &&
              'Images et gabarits d’impression (étape 4)'}
            {activeLibraryTab === 'elements' &&
              'Cadres, caissons, écrans… (étape 5)'}
            {activeLibraryTab === 'furniture' &&
              'Catalogue Business France (étape 6)'}
          </Placeholder>
        )}
      </div>
    </aside>
  )
}

function Placeholder({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-app)] px-3 py-8 text-center text-xs text-[var(--text-muted)]">
      {children}
    </div>
  )
}
