import {
  Image,
  LayoutGrid,
  Sofa,
  SquareStack,
} from 'lucide-react'
import { useEditorStore, type LibraryTab } from '@/store/editorStore'
import { ElementsPanel } from './ElementsPanel'
import { FurniturePanel } from './FurniturePanel'
import { SidePane, SideRail, type RailItem } from './SideRail'
import { StandSetupPanel } from './StandSetupPanel'
import { VisualsPanel } from './VisualsPanel'

const TABS: RailItem[] = [
  { id: 'structure', label: 'Stand', icon: SquareStack },
  { id: 'visuals', label: 'Visuels', icon: Image },
  { id: 'elements', label: 'Objets', icon: LayoutGrid },
  { id: 'furniture', label: 'Mobilier', icon: Sofa },
]

const META: Record<
  LibraryTab,
  { title: string; hint: string }
> = {
  structure: {
    title: 'Stand',
    hint: 'Projet, salon, format sol et ouverture',
  },
  visuals: {
    title: 'Visuels',
    hint: 'Importe puis glisse sur un mur ou une zone',
  },
  elements: {
    title: 'Objets',
    hint: 'Glisse cadres, caissons, écrans… sur un mur',
  },
  furniture: {
    title: 'Mobilier',
    hint: 'Glisse tables, chaises, comptoirs… sur le sol',
  },
}

export function LibraryPanel() {
  const activeLibraryTab = useEditorStore((s) => s.activeLibraryTab)
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab)
  const meta = META[activeLibraryTab]

  return (
    <aside className="flex h-full min-h-0 w-[17.5rem] shrink-0 overflow-hidden border-r border-[var(--border)] bg-[var(--bg-panel)]">
      <SideRail
        items={TABS}
        activeId={activeLibraryTab}
        onSelect={(id) => setLibraryTab(id as LibraryTab)}
        edge="right"
      />
      <SidePane title={meta.title} hint={meta.hint}>
        {activeLibraryTab === 'structure' ? (
          <StandSetupPanel />
        ) : activeLibraryTab === 'visuals' ? (
          <VisualsPanel />
        ) : activeLibraryTab === 'elements' ? (
          <ElementsPanel />
        ) : (
          <FurniturePanel />
        )}
      </SidePane>
    </aside>
  )
}
