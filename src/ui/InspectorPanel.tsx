import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { OpenSide, Wall } from '@/presets'
import {
  SIDE_LABELS,
  wallAxisLength,
  wallDisplayLength,
  wallNetLength,
} from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'
import { NumberField } from './NumberField'
import { ItemInspector } from './ItemInspector'
import { ZoneInspector } from './ZoneInspector'

const ADDABLE: OpenSide[] = ['back', 'left', 'right', 'front']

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

export function InspectorPanel() {
  const stand = useEditorStore((s) => s.stand)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const openCorner = useEditorStore((s) => s.openCorner)
  const selectedWallId = useEditorStore((s) => s.selectedWallId)
  const setFloorWidth = useEditorStore((s) => s.setFloorWidth)
  const setFloorDepth = useEditorStore((s) => s.setFloorDepth)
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

  return (
    <aside className="flex w-[19rem] min-w-0 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg-panel)]">
      <div className="border-b border-[var(--border)] px-4 py-3">
        <h2 className="text-sm font-semibold text-[var(--text)]">Inspecteur</h2>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          Sol fixe · murs libres
        </p>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto p-4">
        <section className="card-soft flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Sol & nom
          </h3>
          <CompanyNameField />
          <div className="rounded-lg bg-[var(--bg-app)] px-3 py-2 text-sm">
            <span className="text-[var(--text-muted)]">Surface </span>
            <span className="font-mono font-medium">{areaM2} m²</span>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
            Cotes BF « entre axes » : l’axe du mur suit la ligne du plan.
          </p>
          <NumberField
            label="Largeur (axe)"
            value={stand.widthAxis}
            onChange={setFloorWidth}
            unit="cm"
            min={50}
            hint="Empreinte sol / axes"
          />
          <NumberField
            label="Profondeur (axe)"
            value={stand.depthAxis}
            onChange={setFloorDepth}
            unit="cm"
            min={50}
            hint="Empreinte sol / axes"
          />
        </section>

        <section className="card-soft flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Murs
          </h3>
          <ul className="flex flex-col gap-1">
            {stand.walls.map((wall) => {
              const active = wall.id === selectedWallId
              const label = wall.side ? SIDE_LABELS[wall.side] : wall.id
              return (
                <li key={wall.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => selectWall(wall.id)}
                    className={[
                      'flex min-w-0 flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <span className="font-medium">{label}</span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {Math.round(wallNetLength(wall))} × {wall.height}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-ghost shrink-0 p-2 text-[var(--text-muted)] hover:text-red-600"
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
            <div className="mt-1 flex flex-wrap gap-1.5">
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
        </section>

        {selectedItemId ? <ItemInspector /> : null}

        {selectedZone && !selectedItemId ? <ZoneInspector /> : null}

        {selected && !selectedZone && !selectedItemId ? (
          <section className="card-soft flex flex-col gap-3 ring-2 ring-[var(--accent-soft)]">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">
                {selected.side ? SIDE_LABELS[selected.side] : 'Mur'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Redimensionne ce mur — le sol ne bouge pas
              </p>
            </div>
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
                Longueur liée au sol ({Math.round(wallDisplayLength(selected))}{' '}
                cm) pour rester joint aux deux côtés.
              </p>
            ) : (
              <NumberField
                label="Longueur nette (face)"
                value={wallDisplayLength(selected)}
                onChange={setSelectedWallLength}
                unit="cm"
                min={10}
                hint="Face visible — l’axe reste sur la ligne du plan."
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
            <div className="flex flex-wrap gap-1.5 pt-1">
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
                + Zone rectangle
              </button>
            </div>
            <button
              type="button"
              className="btn-danger mt-1 inline-flex items-center justify-center gap-2"
              onClick={() => requestRemoveWall(selected, removeWall)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              Retirer ce mur
            </button>
          </section>
        ) : null}

        {!selected && !selectedZone ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-app)] px-3 py-4 text-center text-sm leading-relaxed text-[var(--text-muted)]">
            Clique un mur dans la vue 3D
            <br />
            ou dépose un visuel dessus
          </p>
        ) : null}
      </div>
    </aside>
  )
}

function CompanyNameField() {
  const name = useEditorStore((s) => s.stand.company.name)
  const setCompanyName = useEditorStore((s) => s.setCompanyName)
  const [draft, setDraft] = useState(name)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(name)
  }, [name, focused])

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
        Nom sur la dalle
      </span>
      <input
        type="text"
        className="field-input w-full text-sm"
        value={draft}
        onFocus={(e) => {
          setFocused(true)
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setFocused(false)
          setCompanyName(draft)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
