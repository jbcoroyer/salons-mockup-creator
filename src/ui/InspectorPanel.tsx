import {
  Columns3,
  Frame,
  Lightbulb,
  MousePointer2,
  Sofa as SofaIcon,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { OpenSide, Wall } from '@/presets'
import {
  SIDE_LABELS,
  wallAxisLength,
  wallDisplayLength,
  wallNetLength,
} from '@/lib/standGeometry'
import { resolvePlacedElement } from '@/lib/placedItems'
import { useEditorStore } from '@/store/editorStore'
import { getCatalogFurniture } from '@/catalog/furniture'
import { getCatalogLight } from '@/catalog/lights'
import { FurnitureInspector } from './FurnitureInspector'
import { ItemInspector } from './ItemInspector'
import { LightInspector } from './LightInspector'
import { NumberField } from './NumberField'
import { SidePane, SideRail, type RailItem } from './SideRail'
import { ZoneInspector } from './ZoneInspector'

const ADDABLE: OpenSide[] = ['back', 'left', 'right', 'front']

type PanelId = 'murs' | 'selection'

/** Zones ou visuels présents → confirmation avant suppression. */
function requestRemoveWall(wall: Wall, removeWall: (id: string) => void) {
  const zones = wall.printZones.length
  const visuals = wall.printZones.filter((z) => z.assetId).length
  if (zones === 0) {
    removeWall(wall.id)
    return
  }
  const label = wall.side ? SIDE_LABELS[wall.side] : 'ce mur'
  const detail =
    visuals > 0
      ? `${zones} zone${zones > 1 ? 's' : ''} dont ${visuals} avec visuel`
      : `${zones} zone${zones > 1 ? 's' : ''} d’impression`
  const ok = window.confirm(
    `Supprimer ${label} ?\n${detail} seront perdues.`,
  )
  if (ok) removeWall(wall.id)
}

/**
 * Droite = inspecteur contexte uniquement.
 * Sol / projet : panneau Structure (gauche) — pas de doublon ici.
 */
export function InspectorPanel() {
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)
  const selectedWallId = useEditorStore((s) => s.selectedWallId)
  const setSelectedWallLength = useEditorStore((s) => s.setSelectedWallLength)
  const setSelectedWallHeight = useEditorStore((s) => s.setSelectedWallHeight)
  const setSelectedWallThickness = useEditorStore(
    (s) => s.setSelectedWallThickness,
  )
  const removeWall = useEditorStore((s) => s.removeWall)
  const addWall = useEditorStore((s) => s.addWall)
  const selectWall = useEditorStore((s) => s.selectWall)

  const selectedZone = useEditorStore((s) => s.selectedZone)
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const selectedFurnitureId = useEditorStore((s) => s.selectedFurnitureId)
  const selectedLightId = useEditorStore((s) => s.selectedLightId)
  const addFullWallZone = useEditorStore((s) => s.addFullWallZone)
  const addRectZone = useEditorStore((s) => s.addRectZone)
  const selected = stand.walls.find((w) => w.id === selectedWallId) ?? null
  const missingSides = ADDABLE.filter(
    (side) => !stand.walls.some((w) => w.side === side),
  )
  const lengthLocked =
    openCorner === 'none' &&
    selected != null &&
    (selected.side === 'back' || selected.side === 'front')

  const selectedItem = (stand.placedItems ?? []).find(
    (it) => it.id === selectedItemId,
  )
  const selectedItemLabel =
    selectedItem != null
      ? (resolvePlacedElement(selectedItem)?.label ?? selectedItem.catalogId)
      : null
  const selectedFurniture = (stand.furniture ?? []).find(
    (it) => it.id === selectedFurnitureId,
  )
  const selectedFurnitureLabel =
    selectedFurniture != null
      ? (getCatalogFurniture(selectedFurniture.catalogId)?.label ??
        selectedFurniture.catalogId)
      : null
  const selectedLight = (stand.lights ?? []).find(
    (it) => it.id === selectedLightId,
  )
  const selectedLightLabel =
    selectedLight != null
      ? (getCatalogLight(selectedLight.catalogId)?.label ??
        selectedLight.catalogId)
      : null

  const hasSelection = Boolean(
    selectedLightId ||
      selectedFurnitureId ||
      selectedItemId ||
      selectedZone ||
      selected,
  )

  const [openPanel, setOpenPanel] = useState<PanelId>(
    hasSelection ? 'selection' : 'murs',
  )

  useEffect(() => {
    if (
      selectedLightId ||
      selectedFurnitureId ||
      selectedItemId ||
      selectedZone ||
      selectedWallId
    ) {
      setOpenPanel('selection')
    }
  }, [
    selectedLightId,
    selectedFurnitureId,
    selectedItemId,
    selectedZone,
    selectedWallId,
  ])

  const selectionTitle = selectedLightId
    ? 'Lumière'
    : selectedFurnitureId
      ? 'Mobilier'
      : selectedItemId
        ? 'Objet'
        : selectedZone
          ? 'Zone'
          : selected
            ? 'Mur'
            : 'Sélection'
  const SelectionIcon = selectedLightId
    ? Lightbulb
    : selectedFurnitureId
      ? SofaIcon
      : selectedItemId
        ? Frame
        : selectedZone
          ? Frame
          : MousePointer2

  const railItems: RailItem[] = useMemo(
    () => [
      {
        id: 'murs',
        label: 'Murs',
        tooltip: 'Liste des murs — ajouter ou sélectionner',
        icon: Columns3,
      },
      {
        id: 'selection',
        // Libellé fixe : « Sél. » se confondait avec « Sol »
        label: 'Fiche',
        tooltip: hasSelection
          ? `Fiche — ${selectionTitle.toLowerCase()} sélectionné`
          : 'Fiche — propriétés de la sélection',
        icon: SelectionIcon,
        badge: hasSelection,
      },
    ],
    [SelectionIcon, hasSelection, selectionTitle],
  )

  const paneMeta =
    openPanel === 'murs'
      ? {
          title: 'Murs',
          hint: `${stand.walls.length} mur${stand.walls.length > 1 ? 's' : ''} · clic pour éditer`,
        }
      : {
          title: selectionTitle,
          hint: selectedLightId
            ? (selectedLightLabel ?? 'Propriétés lumière')
            : selectedFurnitureId
              ? (selectedFurnitureLabel ?? 'Propriétés mobilier')
              : selectedItemId
                ? (selectedItemLabel ?? 'Propriétés de l’objet')
                : selectedZone
                  ? 'Recadrage et dimensions'
                  : selected
                    ? selected.side
                      ? SIDE_LABELS[selected.side]
                      : 'Propriétés du mur'
                    : 'Sélectionne un élément dans la vue',
        }

  return (
    <aside className="flex h-full min-h-0 w-[19rem] shrink-0 overflow-hidden border-l border-[var(--border)] bg-[var(--bg-panel)]">
      <SidePane title={paneMeta.title} hint={paneMeta.hint}>
        {openPanel === 'murs' ? (
          <>
            <ul className="flex flex-col gap-1">
              {stand.walls.map((wall) => {
                const active = wall.id === selectedWallId
                const label = wall.side ? SIDE_LABELS[wall.side] : wall.id
                return (
                  <li key={wall.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        selectWall(wall.id)
                        setOpenPanel('selection')
                      }}
                      className={[
                        'flex min-w-0 flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
                      ].join(' ')}
                    >
                      <span className="font-medium">{label}</span>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {Math.round(wallNetLength(wall))} × {wall.height}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-red-600"
                      title={`Supprimer ${label}`}
                      aria-label={`Supprimer ${label}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        requestRemoveWall(wall, removeWall)
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                )
              })}
            </ul>
            {missingSides.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {missingSides.map((side) => (
                  <button
                    key={side}
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => addWall(side)}
                  >
                    + {SIDE_LABELS[side]}
                  </button>
                ))}
              </div>
            ) : null}
            <p className="rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Sol et surface m² → panneau{' '}
              <span className="font-medium text-[var(--text)]">Stand</span> à
              gauche.
            </p>
          </>
        ) : null}

        {openPanel === 'selection' ? (
          <>
            {selectedLightId ? <LightInspector /> : null}
            {selectedFurnitureId && !selectedLightId ? (
              <FurnitureInspector />
            ) : null}
            {selectedItemId && !selectedFurnitureId && !selectedLightId ? (
              <ItemInspector />
            ) : null}
            {selectedZone &&
            !selectedItemId &&
            !selectedFurnitureId &&
            !selectedLightId ? (
              <ZoneInspector />
            ) : null}
            {selected &&
            !selectedZone &&
            !selectedItemId &&
            !selectedFurnitureId &&
            !selectedLightId ? (
              <div className="flex min-w-0 flex-col gap-3">
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-xs">
                  <div>
                    <span className="text-[var(--text-muted)]">Cote axe </span>
                    <span className="font-mono font-medium">
                      {Math.round(wallAxisLength(selected, stand))} cm
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Cote nette </span>
                    <span className="font-mono font-medium">
                      {Math.round(wallNetLength(selected))} cm
                    </span>
                  </div>
                </div>
                {lengthLocked ? (
                  <p className="rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-xs text-[var(--text-muted)]">
                    Longueur liée au sol (
                    {Math.round(wallDisplayLength(selected))} cm).
                  </p>
                ) : (
                  <NumberField
                    label="Longueur nette"
                    value={wallDisplayLength(selected)}
                    onChange={setSelectedWallLength}
                    unit="cm"
                    min={10}
                  />
                )}
                <NumberField
                  label="Hauteur"
                  value={selected.height}
                  onChange={setSelectedWallHeight}
                  unit="cm"
                  min={10}
                />
                <NumberField
                  label="Épaisseur"
                  value={selected.thickness}
                  onChange={setSelectedWallThickness}
                  unit="cm"
                  min={1}
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => addFullWallZone(selected.id)}
                  >
                    Zone mur entier
                  </button>
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => addRectZone(selected.id)}
                  >
                    + Zone
                  </button>
                </div>
                <button
                  type="button"
                  className="btn-danger inline-flex items-center justify-center gap-2"
                  onClick={() => requestRemoveWall(selected, removeWall)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  Retirer ce mur
                </button>
              </div>
            ) : null}
            {!selectedLightId &&
            !selectedFurnitureId &&
            !selectedItemId &&
            !selectedZone &&
            !selected ? (
              <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-app)] px-3 py-8 text-center text-sm text-[var(--text-muted)]">
                Clique un mur, un objet
                <br />
                ou une lumière dans la vue 3D
              </p>
            ) : null}
          </>
        ) : null}
      </SidePane>
      <SideRail
        items={railItems}
        activeId={openPanel}
        onSelect={(id) => setOpenPanel(id as PanelId)}
        edge="left"
        ariaLabel="Inspecteur"
      />
    </aside>
  )
}
