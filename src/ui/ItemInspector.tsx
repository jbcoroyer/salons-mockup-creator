import type { ReactNode } from 'react'
import { Copy, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react'
import { getCatalogElement } from '@/catalog/elements'
import { alertsForItem } from '@/lib/placedItems'
import { getShowPreset } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { NumberField } from './NumberField'

/** Inspecteur d’un PlacedItem accroché. */
export function ItemInspector() {
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const stand = useEditorStore((s) => s.stand)
  const assets = useEditorStore((s) => s.assets)
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const updateSelectedItem = useEditorStore((s) => s.updateSelectedItem)
  const moveSelectedItem = useEditorStore((s) => s.moveSelectedItem)
  const assignAssetToSelectedItem = useEditorStore(
    (s) => s.assignAssetToSelectedItem,
  )
  const removeSelectedItem = useEditorStore((s) => s.removeSelectedItem)
  const duplicateSelectedItem = useEditorStore((s) => s.duplicateSelectedItem)
  const toggleSelectedItemLocked = useEditorStore(
    (s) => s.toggleSelectedItemLocked,
  )
  const toggleSelectedItemHidden = useEditorStore(
    (s) => s.toggleSelectedItemHidden,
  )

  const item = (stand.placedItems ?? []).find((it) => it.id === selectedItemId)
  if (!item) return null

  const catalog = getCatalogElement(item.catalogId)
  const wall = stand.walls.find((w) => w.id === item.attachedToWallId)
  const preset = getShowPreset(presetId)
  const alerts = alertsForItem(item, wall, catalog, preset)
  const locked = Boolean(item.locked)

  return (
    <section className="card-soft flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Objet accroché
          </h3>
          <p className="mt-0.5 text-sm font-medium text-[var(--text)]">
            {catalog?.label ?? item.catalogId}
          </p>
        </div>
        <div className="flex gap-1">
          <IconBtn
            title={item.locked ? 'Déverrouiller' : 'Verrouiller'}
            onClick={() => toggleSelectedItemLocked()}
          >
            {item.locked ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <Unlock className="h-3.5 w-3.5" />
            )}
          </IconBtn>
          <IconBtn
            title={item.hidden ? 'Afficher' : 'Masquer'}
            onClick={() => toggleSelectedItemHidden()}
          >
            {item.hidden ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
          </IconBtn>
          <IconBtn title="Dupliquer (⌘D)" onClick={() => duplicateSelectedItem()}>
            <Copy className="h-3.5 w-3.5" />
          </IconBtn>
          <IconBtn
            title="Supprimer"
            danger
            onClick={() => removeSelectedItem()}
            disabled={locked}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconBtn>
        </div>
      </div>

      {alerts.map((a) => (
        <div
          key={a.code}
          role="alert"
          className={[
            'rounded-lg px-2.5 py-2 text-xs font-medium',
            a.level === 'error'
              ? 'border border-red-300 bg-red-50 text-red-700'
              : a.level === 'warning'
                ? 'border border-amber-300 bg-amber-50 text-amber-800'
                : 'border border-sky-200 bg-sky-50 text-sky-800',
          ].join(' ')}
        >
          {a.message}
        </div>
      ))}

      <div className="grid grid-cols-2 gap-2">
        <NumberField
          label="X (cm)"
          value={Math.round(item.x * 10) / 10}
          min={0}
          step={5}
          disabled={locked}
          onChange={(v) => moveSelectedItem(v, item.y, true)}
        />
        <NumberField
          label="Y (cm)"
          value={Math.round(item.y * 10) / 10}
          min={0}
          step={5}
          disabled={locked}
          onChange={(v) => moveSelectedItem(item.x, v, true)}
        />
        <NumberField
          label="Rotation °"
          value={item.rotation}
          min={-180}
          max={180}
          step={1}
          disabled={locked}
          onChange={(v) => updateSelectedItem({ rotation: v })}
        />
        {catalog ? (
          <div className="rounded-lg bg-[var(--bg-app)] px-2 py-1.5 text-[10px] text-[var(--text-muted)]">
            <div className="font-mono">
              {catalog.width}×{catalog.height}×{catalog.depth}
            </div>
            <div>{catalog.weightKg} kg</div>
          </div>
        ) : null}
      </div>

      {catalog?.acceptsVisual ? (
        <>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Visuel dans le cadre
            </span>
            <select
              className="field-input w-full text-sm"
              disabled={locked}
              value={item.assetId ?? ''}
              onChange={(e) =>
                assignAssetToSelectedItem(e.target.value || undefined)
              }
            >
              <option value="">— Aucun —</option>
              {Object.values(assets).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--text-muted)]">Fit</span>
              <select
                className="field-input text-sm"
                disabled={locked}
                value={item.fit}
                onChange={(e) =>
                  updateSelectedItem({
                    fit: e.target.value as 'cover' | 'contain' | 'stretch',
                  })
                }
              >
                <option value="cover">Cover</option>
                <option value="contain">Contain</option>
                <option value="stretch">Stretch</option>
              </select>
            </label>
            <NumberField
              label="Zoom"
              value={item.scale}
              min={0.2}
              max={4}
              step={0.05}
              disabled={locked}
              onChange={(v) => updateSelectedItem({ scale: v })}
            />
            <NumberField
              label="Offset X"
              value={item.offset[0]}
              min={-1}
              max={1}
              step={0.05}
              disabled={locked}
              onChange={(v) =>
                updateSelectedItem({ offset: [v, item.offset[1]] })
              }
            />
          </div>
        </>
      ) : null}
    </section>
  )
}

function IconBtn({
  children,
  title,
  onClick,
  danger,
  disabled,
}: {
  children: ReactNode
  title: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={[
        'rounded-md p-1.5 transition-colors disabled:opacity-40',
        danger
          ? 'text-red-600 hover:bg-red-50'
          : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
