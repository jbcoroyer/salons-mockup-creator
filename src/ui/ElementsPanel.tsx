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

/** Bibliothèque Objets — glisser vers un mur. */
export function ElementsPanel() {
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const placedItems = useEditorStore((s) => s.stand.placedItems ?? EMPTY_ITEMS)
  const walls = useEditorStore((s) => s.stand.walls)
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const selectItem = useEditorStore((s) => s.selectItem)
  const preset = getShowPreset(presetId)

  const forbiddenCount = placedItems.filter((it) => {
    const cat = getCatalogElement(it.catalogId)
    return (
      cat?.forbiddenTag &&
      preset?.forbiddenItems.includes(cat.forbiddenTag)
    )
  }).length

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Glisse un élément sur un mur. Aimantation 5 cm · axe 160 cm. Visuel
        dans les cadres via l’inspecteur.
      </p>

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
        return (
          <section key={kind} className="flex flex-col gap-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {KIND_LABELS[kind]}
            </h3>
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
                        'flex w-full cursor-grab flex-col rounded-lg border px-2.5 py-2 text-left transition-colors active:cursor-grabbing',
                        banned
                          ? 'border-red-300 bg-red-50/80'
                          : 'border-[var(--border)] bg-[var(--bg-app)] hover:border-[var(--accent)] hover:bg-[var(--bg-hover)]',
                      ].join(' ')}
                    >
                      <span className="text-xs font-medium text-[var(--text)]">
                        {el.label}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {el.width}×{el.height}×{el.depth} cm
                        {el.weightKg > 20 ? ' · renfort' : ''}
                        {banned ? ' · interdit' : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      {placedItems.length > 0 ? (
        <section className="flex flex-col gap-1.5 border-t border-[var(--border)] pt-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Sur le stand ({placedItems.length})
          </h3>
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
                        ? 'bg-[var(--bg-panel-elevated)] shadow-[var(--shadow-soft)]'
                        : 'hover:bg-[var(--bg-hover)]',
                      err ? 'text-red-700' : 'text-[var(--text)]',
                    ].join(' ')}
                  >
                    <span className="font-medium">
                      {cat?.label ?? it.catalogId}
                      {it.locked ? ' 🔒' : ''}
                      {it.hidden ? ' (masqué)' : ''}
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
        </section>
      ) : null}
    </div>
  )
}
