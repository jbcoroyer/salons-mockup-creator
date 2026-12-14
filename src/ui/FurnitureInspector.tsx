import { useState } from 'react'
import {
  FURNITURE_FINISH_COLORS,
  getCatalogFurniture,
  type FurnitureFinish,
} from '@/catalog/furniture'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'
import { NumberField } from './NumberField'

const FINISHES: FurnitureFinish[] = ['white', 'black', 'alu', 'wood', 'none']

/** Inspecteur mobilier sol. */
export function FurnitureInspector() {
  const selectedFurnitureId = useEditorStore((s) => s.selectedFurnitureId)
  const furniture = useEditorStore((s) => s.stand.furniture ?? [])
  const update = useEditorStore((s) => s.updateSelectedFurniture)
  const rotate = useEditorStore((s) => s.rotateSelectedFurniture)
  const remove = useEditorStore((s) => s.removeSelectedFurniture)
  const duplicate = useEditorStore((s) => s.duplicateSelectedFurniture)
  const toggleLock = useEditorStore((s) => s.toggleSelectedFurnitureLocked)
  const warning = useEditorStore((s) => s.furnitureCollisionWarning)
  const [openSize, setOpenSize] = useState(true)
  const [openPose, setOpenPose] = useState(true)

  const item = furniture.find((f) => f.id === selectedFurnitureId)
  if (!item) return null
  const cat = getCatalogFurniture(item.catalogId)
  const w = item.width ?? cat?.width ?? 0
  const d = item.depth ?? cat?.depth ?? 0
  const h = item.height ?? cat?.height ?? 0
  const finish = (item.finish ?? cat?.finish ?? 'white') as FurnitureFinish

  return (
    <div className="flex flex-col gap-2">
      <div className="px-0.5">
        <p className="text-sm font-semibold text-[var(--text)]">
          {cat?.label ?? item.catalogId}
        </p>
        <p className="text-[11px] text-[var(--text-muted)]">
          Sol · Y = 0
          {cat?.cotesSource === 'guide-bf' ? ' · cotes BF' : null}
          {cat?.cotesSource === 'standard-salon' ? ' · cotes standard' : null}
        </p>
      </div>

      {warning ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
          {warning}
        </div>
      ) : null}

      <CollapsibleSection
        title="Taille & finition"
        open={openSize}
        onToggle={() => setOpenSize((v) => !v)}
      >
        <div className="grid grid-cols-3 gap-2">
          <NumberField
            label="L"
            value={w}
            onChange={(v) => update({ width: v })}
            min={10}
            max={300}
          />
          <NumberField
            label="P"
            value={d}
            onChange={(v) => update({ depth: v })}
            min={10}
            max={300}
          />
          <NumberField
            label="H"
            value={h}
            onChange={(v) => update({ height: v })}
            min={10}
            max={250}
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {FINISHES.map((f) => (
            <button
              key={f}
              type="button"
              title={f}
              onClick={() => update({ finish: f })}
              className={[
                'h-6 w-6 rounded-full border',
                finish === f
                  ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                  : 'border-[var(--border)]',
              ].join(' ')}
              style={{ background: FURNITURE_FINISH_COLORS[f] }}
            />
          ))}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Position"
        open={openPose}
        onToggle={() => setOpenPose((v) => !v)}
      >
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="X"
            value={item.x}
            onChange={(v) => update({ x: v })}
            step={5}
          />
          <NumberField
            label="Z"
            value={item.z}
            onChange={(v) => update({ z: v })}
            step={5}
          />
        </div>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            className="flex-1 rounded-lg border border-[var(--border)] px-2 py-1.5 text-xs"
            onClick={() => rotate(90)}
            disabled={item.locked}
          >
            Tourner 90°
          </button>
          <span className="self-center font-mono text-[11px] text-[var(--text-muted)]">
            {item.rotationY ?? 0}°
          </span>
        </div>
      </CollapsibleSection>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs"
          onClick={() => toggleLock()}
        >
          {item.locked ? 'Déverrouiller' : 'Verrouiller'}
        </button>
        <button
          type="button"
          className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs"
          onClick={() => duplicate()}
        >
          Dupliquer
        </button>
        <button
          type="button"
          className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700"
          onClick={() => remove()}
        >
          Supprimer
        </button>
      </div>
    </div>
  )
}
