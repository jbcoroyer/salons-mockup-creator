import { useState } from 'react'
import {
  catalogFurniture,
  FURNITURE_KIND_LABELS,
  getCatalogFurniture,
  type FurnitureKind,
} from '@/catalog/furniture'
import { FURNITURE_DRAG_MIME } from '@/lib/assetDrag'
import { preloadFurnitureModel } from '@/lib/placeFurniture'
import type { PlacedFurniture } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'

const EMPTY: PlacedFurniture[] = []

const ORDER: FurnitureKind[] = [
  'counter',
  'table',
  'table_high',
  'table_low',
  'chair',
  'stool',
  'armchair',
  'sofa',
  'bench',
  'storage',
  'shelf',
  'display',
  'plant',
  'prop',
  'lamp',
  'bin',
]

/** Bibliothèque Mobilier BF — glisser vers le sol. */
export function FurniturePanel() {
  const furniture = useEditorStore((s) => s.stand.furniture ?? EMPTY)
  const selectedFurnitureId = useEditorStore((s) => s.selectedFurnitureId)
  const selectFurniture = useEditorStore((s) => s.selectFurniture)
  const warning = useEditorStore((s) => s.furnitureCollisionWarning)
  const clearFurnitureWarning = useEditorStore((s) => s.clearFurnitureWarning)
  const [openKind, setOpenKind] = useState<FurnitureKind | 'placed'>('counter')

  return (
    <div className="flex flex-col gap-2">
      {warning ? (
        <div
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
          role="status"
        >
          {warning}
          <button
            type="button"
            className="ml-2 underline"
            onClick={() => clearFurnitureWarning()}
          >
            OK
          </button>
        </div>
      ) : null}

      <p className="px-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
        Glisse sur le sol · clic → flèches axes · snap 5 cm · rotation 90°.
        Mobilier BF
        (cotes VIV) + plantes / props contexte (CC0).
      </p>

      {ORDER.map((kind) => {
        const items = catalogFurniture.filter((e) => e.kind === kind)
        if (items.length === 0) return null
        const open = openKind === kind
        return (
          <CollapsibleSection
            key={kind}
            title={FURNITURE_KIND_LABELS[kind]}
            summary={`${items.length}`}
            open={open}
            onToggle={() => setOpenKind(open ? 'placed' : kind)}
          >
            <ul className="flex flex-col gap-1">
              {items.map((el) => (
                <li key={el.id}>
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(FURNITURE_DRAG_MIME, el.id)
                      e.dataTransfer.effectAllowed = 'copy'
                      preloadFurnitureModel(el.id)
                    }}
                    className="flex w-full cursor-grab flex-col rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-hover)] active:cursor-grabbing"
                  >
                    <span className="text-xs font-medium text-[var(--text)]">
                      {el.label}
                      {el.kit ? (
                        <span className="ml-1 text-[10px] font-normal text-[var(--text-muted)]">
                          kit
                        </span>
                      ) : null}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {el.width}×{el.depth}×{el.height} cm
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </CollapsibleSection>
        )
      })}

      {furniture.length > 0 ? (
        <CollapsibleSection
          title="Sur le stand"
          summary={`${furniture.length}`}
          open={openKind === 'placed'}
          onToggle={() =>
            setOpenKind(openKind === 'placed' ? 'counter' : 'placed')
          }
        >
          <ul className="flex flex-col gap-1">
            {furniture.map((it) => {
              const cat = getCatalogFurniture(it.catalogId)
              const active = it.id === selectedFurnitureId
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    onClick={() => selectFurniture(it.id)}
                    className={[
                      'flex w-full flex-col rounded-lg px-2.5 py-2 text-left text-xs',
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <span className="font-medium">
                      {cat?.label ?? it.catalogId}
                    </span>
                    <span className="font-mono text-[10px] opacity-70">
                      {Math.round(it.x)}, {Math.round(it.z)} ·{' '}
                      {it.rotationY ?? 0}°
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </CollapsibleSection>
      ) : null}
    </div>
  )
}
