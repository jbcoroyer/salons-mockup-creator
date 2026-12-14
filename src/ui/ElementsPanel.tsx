import { useState } from 'react'
import {
  catalogElements,
  getCatalogElement,
  KIND_LABELS,
  type ElementKind,
} from '@/catalog/elements'
import { ELEMENT_DRAG_MIME } from '@/lib/assetDrag'
import { alertsForItem, resolvePlacedElement } from '@/lib/placedItems'
import { getShowPreset, type PlacedItem } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'

const EMPTY_ITEMS: PlacedItem[] = []

const ORDER: ElementKind[] = [
  'frame',
  'pvc',
  'lightbox',
  'logo',
  'screen',
  'shelf',
  'totem',
  'forbidden',
]

/** Bibliothèque Objets — catégories repliables, glisser vers un mur. */
export function ElementsPanel() {
  const presetId = useEditorStore((s) => s.selectedPresetId)
  // Pas de `?? []` inline : nouvelle ref à chaque getSnapshot → boucle React
  const placedItems = useEditorStore((s) => s.stand.placedItems ?? EMPTY_ITEMS)
  const walls = useEditorStore((s) => s.stand.walls)
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const selectItem = useEditorStore((s) => s.selectItem)
  const preset = getShowPreset(presetId)

  const [openKind, setOpenKind] = useState<ElementKind | 'placed'>('frame')

  const forbiddenCount = placedItems.filter((it) => {
    const cat = getCatalogElement(it.catalogId)
    return (
      cat?.forbiddenTag &&
      preset?.forbiddenItems.includes(cat.forbiddenTag)
    )
  }).length

  return (
    <div className="flex flex-col gap-2">
      {forbiddenCount > 0 ? (
        <div
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
          role="alert"
        >
          {forbiddenCount} objet
          {forbiddenCount > 1 ? 's' : ''} interdit
          {forbiddenCount > 1 ? 's' : ''} sur ce salon
        </div>
      ) : null}

      {ORDER.map((kind) => {
        const items = catalogElements.filter((e) => e.kind === kind)
        if (items.length === 0) return null
        const open = openKind === kind
        return (
          <CollapsibleSection
            key={kind}
            title={KIND_LABELS[kind]}
            summary={`${items.length} modèle${items.length > 1 ? 's' : ''}`}
            open={open}
            onToggle={() => setOpenKind(open ? 'placed' : kind)}
          >
            <ul className="flex flex-col gap-1">
              {items.map((el) => {
                const banned =
                  Boolean(el.forbiddenTag) &&
                  Boolean(preset?.forbiddenItems.includes(el.forbiddenTag!))
                return (
                  <li key={el.id}>
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(ELEMENT_DRAG_MIME, el.id)
                        e.dataTransfer.effectAllowed = 'copy'
                      }}
                      className={[
                        'flex w-full cursor-grab flex-col rounded-lg px-2.5 py-2 text-left transition-colors active:cursor-grabbing',
                        banned
                          ? 'bg-red-50/80'
                          : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
                      ].join(' ')}
                    >
                      <span className="text-xs font-medium text-[var(--text)]">
                        {el.label}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {el.width}×{el.height} cm
                        {banned ? ' · interdit' : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </CollapsibleSection>
        )
      })}

      {placedItems.length > 0 ? (
        <CollapsibleSection
          title="Sur le stand"
          summary={`${placedItems.length} objet${placedItems.length > 1 ? 's' : ''}`}
          open={openKind === 'placed'}
          onToggle={() =>
            setOpenKind(openKind === 'placed' ? 'frame' : 'placed')
          }
        >
          <ul className="flex flex-col gap-1">
            {placedItems.map((it) => {
              const cat = resolvePlacedElement(it)
              const wall = walls.find((w) => w.id === it.attachedToWallId)
              const alerts = alertsForItem(it, wall, cat, preset)
              const err = alerts.some((a) => a.level === 'error')
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    onClick={() => selectItem(it.id)}
                    className={[
                      'flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left text-xs',
                      selectedItemId === it.id
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
                      err ? 'text-red-700' : '',
                    ].join(' ')}
                  >
                    <span className="font-medium">
                      {cat?.label ?? it.catalogId}
                      {it.locked ? ' · verrouillé' : ''}
                      {it.hidden ? ' · masqué' : ''}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {cat
                        ? `${Math.round(cat.width)}×${Math.round(cat.height)}`
                        : '—'}{' '}
                      · x {Math.round(it.x)} · y {Math.round(it.y)}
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
