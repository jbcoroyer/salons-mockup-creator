import { Armchair, Building2, Frame, Images, Lightbulb } from 'lucide-react'
import { useEditorStore, type LibraryTab } from '@/store/editorStore'
import { ElementsPanel } from './ElementsPanel'
import { FurniturePanel } from './FurniturePanel'
import { LightsPanel } from './LightsPanel'
import { SidePane, SideRail, type RailItem } from './SideRail'
import { StandSetupPanel } from './StandSetupPanel'
import { VisualsPanel } from './VisualsPanel'

/** Gauche = bibliothèques (un job par onglet). Sol/projet ici uniquement. */
const TABS: RailItem[] = [
  {
    id: 'structure',
    label: 'Stand',
    tooltip: 'Structure — projet, sol, ouverture',
    icon: Building2,
  },
  {
    id: 'visuals',
    label: 'Visuels',
    tooltip: 'Visuels — importer et poser sur un mur',
    icon: Images,
  },
  {
    id: 'elements',
    label: 'Mur',
    tooltip: 'Objets mur — cadres, écrans, caissons…',
    icon: Frame,
  },
  {
    id: 'furniture',
    label: 'Mobilier',
    tooltip: 'Mobilier — tables, chaises, comptoirs…',
    icon: Armchair,
  },
  {
    id: 'lights',
    label: 'Lumières',
    tooltip: 'Lumières — LED, spots, ambiance',
    icon: Lightbulb,
  },
]

const META: Record<LibraryTab, { title: string; hint: string }> = {
  structure: {
    title: 'Structure stand',
    hint: 'Projet, salon, format sol et ouverture — seul endroit pour le sol',
  },
  visuals: {
    title: 'Visuels',
    hint: 'Importe puis glisse sur un mur ou une zone',
  },
  elements: {
    title: 'Objets mur',
    hint: 'Glisse cadres, caissons, écrans… sur un mur',
  },
  furniture: {
    title: 'Mobilier',
    hint: 'Glisse tables, chaises, comptoirs… sur le sol',
  },
  lights: {
    title: 'Lumières',
    hint: 'Sources lumineuses — catalogue bientôt branché',
  },
}

export function LibraryPanel() {
  const activeLibraryTab = useEditorStore((s) => s.activeLibraryTab)
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab)
  const meta = META[activeLibraryTab]

  return (
    <aside className="flex h-full min-h-0 w-[18.75rem] shrink-0 overflow-hidden border-r border-[var(--border)] bg-[var(--bg-panel)]">
      <SideRail
        items={TABS}
        activeId={activeLibraryTab}
        onSelect={(id) => setLibraryTab(id as LibraryTab)}
        edge="right"
        ariaLabel="Bibliothèques"
      />
      <SidePane title={meta.title} hint={meta.hint}>
        {activeLibraryTab === 'structure' ? (
          <StandSetupPanel />
        ) : activeLibraryTab === 'visuals' ? (
          <VisualsPanel />
        ) : activeLibraryTab === 'elements' ? (
          <ElementsPanel />
        ) : activeLibraryTab === 'furniture' ? (
          <FurniturePanel />
        ) : (
          <LightsPanel />
        )}
      </SidePane>
    </aside>
  )
}
