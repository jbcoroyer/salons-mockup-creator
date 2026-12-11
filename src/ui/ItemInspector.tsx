import { useState, type ReactNode } from 'react'
import { Copy, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react'
import { getCatalogElement, type ElementFinish } from '@/catalog/elements'
import { resolvePlacedElement, alertsForItem } from '@/lib/placedItems'
import { getShowPreset } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'
import { NumberField } from './NumberField'

const FINISH_OPTIONS: { value: ElementFinish; label: string }[] = [
  { value: 'alu', label: 'Aluminium' },
  { value: 'black', label: 'Noir' },
  { value: 'white', label: 'Blanc' },
  { value: 'wood', label: 'Bois' },
  { value: 'none', label: 'Sans cadre' },
]

type SectionId = 'taille' | 'pose' | 'visuel'

/** Inspecteur PlacedItem — sections repliables. */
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

  const [openSection, setOpenSection] = useState<SectionId>('taille')

  const item = (stand.placedItems ?? []).find((it) => it.id === selectedItemId)
  if (!item) return null

  const catalog = resolvePlacedElement(item)
  const catalogBase = getCatalogElement(item.catalogId)
  const wall = stand.walls.find((w) => w.id === item.attachedToWallId)
  const preset = getShowPreset(presetId)
  const alerts = alertsForItem(item, wall, catalog, preset)
  const locked = Boolean(item.locked)
  const sizeTweaked =
    catalogBase != null &&
    catalog != null &&
    (catalog.width !== catalogBase.width ||
      catalog.height !== catalogBase.height ||
      catalog.depth !== catalogBase.depth ||
      catalog.finish !== catalogBase.finish)

  const toggle = (id: SectionId) => {
    setOpenSection((cur) => (cur === id ? cur : id))
  }

  const finishLabel =
    FINISH_OPTIONS.find((f) => f.value === (catalog?.finish ?? 'none'))
      ?.label ?? '—'

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[var(--text)]">
            {catalog?.label ?? item.catalogId}
          </p>
          {catalogBase ? (
            <p className="text-[10px] text-[var(--text-muted)]">
              Ref. {catalogBase.width}×{catalogBase.height}
              {sizeTweaked ? ' · modifiée' : ''} · {catalogBase.weightKg} kg
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-0.5">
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

      <CollapsibleSection
        title="Taille & finition"
        summary={`${Math.round(catalog?.width ?? 0)}×${Math.round(catalog?.height ?? 0)} · ${finishLabel}`}
        open={openSection === 'taille'}
        onToggle={() => toggle('taille')}
      >
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <NumberField
            label="Largeur"
            value={catalog?.width ?? item.width ?? 0}
            unit="cm"
            min={5}
            max={600}
            step={1}
            disabled={locked}
            onChange={(v) => updateSelectedItem({ width: v })}
          />
          <NumberField
            label="Hauteur"
            value={catalog?.height ?? item.height ?? 0}
            unit="cm"
            min={5}
            max={600}
            step={1}
            disabled={locked}
            onChange={(v) => updateSelectedItem({ height: v })}
          />
        </div>
        <NumberField
          label="Profondeur"
          value={catalog?.depth ?? item.depth ?? 0}
          unit="cm"
          min={0}
          max={80}
          step={0.5}
          disabled={locked}
          onChange={(v) => updateSelectedItem({ depth: v })}
        />
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
            Finition
          </span>
          <select
            className="field-input w-full min-w-0 text-sm"
            disabled={locked}
            value={catalog?.finish ?? item.finish ?? 'none'}
            onChange={(e) =>
              updateSelectedItem({ finish: e.target.value as ElementFinish })
            }
          >
            {FINISH_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </CollapsibleSection>

      <CollapsibleSection
        title="Position"
        summary={`x ${Math.round(item.x)} · y ${Math.round(item.y)} · ${item.rotation}°`}
        open={openSection === 'pose'}
        onToggle={() => toggle('pose')}
      >
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <NumberField
            label="X"
            value={Math.round(item.x * 10) / 10}
            unit="cm"
            min={0}
            step={5}
            disabled={locked}
            onChange={(v) => moveSelectedItem(v, item.y, true)}
          />
          <NumberField
            label="Y"
            value={Math.round(item.y * 10) / 10}
            unit="cm"
            min={0}
            step={5}
            disabled={locked}
            onChange={(v) => moveSelectedItem(item.x, v, true)}
          />
        </div>
        <NumberField
          label="Rotation"
          value={item.rotation}
          unit="°"
          min={-180}
          max={180}
          step={1}
          disabled={locked}
          onChange={(v) => updateSelectedItem({ rotation: v })}
        />
      </CollapsibleSection>

      {catalog?.acceptsVisual ? (
        <CollapsibleSection
          title="Visuel"
          summary={
            item.assetId
              ? (assets[item.assetId]?.name ?? 'Assigné')
              : 'Aucun'
          }
          open={openSection === 'visuel'}
          onToggle={() => toggle('visuel')}
        >
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Fichier
            </span>
            <select
              className="field-input w-full min-w-0 text-sm"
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
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Ajustement
            </span>
            <div className="flex min-w-0 gap-1">
              {(['cover', 'contain', 'stretch'] as const).map((fit) => (
                <FitButton
                  key={fit}
                  fit={fit}
                  active={item.fit === fit}
                  disabled={locked}
                  onClick={() => updateSelectedItem({ fit })}
                />
              ))}
            </div>
          </div>
          <NumberField
            label="Zoom"
            value={item.scale}
            unit="×"
            min={0.2}
            max={4}
            step={0.05}
            disabled={locked}
            onChange={(v) => updateSelectedItem({ scale: v })}
          />
          <NumberField
            label="Décalage H"
            value={item.offset[0]}
            min={-1}
            max={1}
            step={0.05}
            disabled={locked}
            hint="−1 à 1"
            onChange={(v) =>
              updateSelectedItem({ offset: [v, item.offset[1]] })
            }
          />
          <NumberField
            label="Décalage V"
            value={item.offset[1]}
            min={-1}
            max={1}
            step={0.05}
            disabled={locked}
            hint="−1 à 1"
            onChange={(v) =>
              updateSelectedItem({ offset: [item.offset[0], v] })
            }
          />
        </CollapsibleSection>
      ) : null}
    </div>
  )
}

function FitButton({
  fit,
  active,
  disabled,
  onClick,
}: {
  fit: 'cover' | 'contain' | 'stretch'
  active: boolean
  disabled?: boolean
  onClick: () => void
}) {
  const labels = {
    cover: 'Cover',
    contain: 'Contain',
    stretch: 'Étirer',
  } as const
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        'min-w-0 flex-1 truncate rounded-lg px-1.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-40',
        active
          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
          : 'bg-[var(--bg-app)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]',
      ].join(' ')}
    >
      {labels[fit]}
    </button>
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
