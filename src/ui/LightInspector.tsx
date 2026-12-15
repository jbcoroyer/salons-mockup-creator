import { useState } from 'react'
import {
  getCatalogLight,
  kelvinLabel,
  LIGHT_KIND_LABELS,
} from '@/catalog/lights'
import { kelvinToHex } from '@/lib/kelvin'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'
import { NumberField } from './NumberField'

const KELVIN_PRESETS = [2700, 3000, 3500, 4000, 5000, 6500] as const

/** Inspecteur lumière placée. */
export function LightInspector() {
  const selectedLightId = useEditorStore((s) => s.selectedLightId)
  const lights = useEditorStore((s) => s.stand.lights ?? [])
  const update = useEditorStore((s) => s.updateSelectedLight)
  const rotate = useEditorStore((s) => s.rotateSelectedLight)
  const remove = useEditorStore((s) => s.removeSelectedLight)
  const duplicate = useEditorStore((s) => s.duplicateSelectedLight)
  const toggleLock = useEditorStore((s) => s.toggleSelectedLightLocked)
  const [openLight, setOpenLight] = useState(true)
  const [openPose, setOpenPose] = useState(true)

  const item = lights.find((f) => f.id === selectedLightId)
  if (!item) return null
  const cat = getCatalogLight(item.catalogId)
  const beam = item.beamDeg ?? cat?.defaultBeamDeg ?? 45
  const swatch = kelvinToHex(item.kelvin)

  return (
    <div className="flex flex-col gap-2">
      <div className="px-0.5">
        <p className="text-sm font-semibold text-[var(--text)]">
          {cat?.label ?? item.catalogId}
        </p>
        <p className="text-[11px] text-[var(--text-muted)]">
          {cat ? LIGHT_KIND_LABELS[cat.kind] : 'Lumière'} · volume stand
        </p>
      </div>

      <CollapsibleSection
        title="Lumière"
        open={openLight}
        onToggle={() => setOpenLight((v) => !v)}
      >
        <NumberField
          label="Intensité"
          value={item.intensity}
          onChange={(v) => update({ intensity: v })}
          unit="%"
          min={0}
          max={100}
          disabled={item.locked}
        />
        <div className="mt-2">
          <NumberField
            label="Chaleur"
            value={item.kelvin}
            onChange={(v) => update({ kelvin: v })}
            unit="K"
            min={2000}
            max={8000}
            hint={kelvinLabel(item.kelvin)}
            disabled={item.locked}
          />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className="h-5 w-5 shrink-0 rounded-full border border-[var(--border)]"
              style={{ background: swatch }}
              title={swatch}
              aria-hidden
            />
            {KELVIN_PRESETS.map((k) => (
              <button
                key={k}
                type="button"
                disabled={item.locked}
                onClick={() => update({ kelvin: k })}
                className={[
                  'rounded-md border px-1.5 py-0.5 font-mono text-[10px]',
                  item.kelvin === k
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]',
                ].join(' ')}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2">
          <NumberField
            label="Faisceau"
            value={beam}
            onChange={(v) => update({ beamDeg: v })}
            unit="°"
            min={5}
            max={160}
            disabled={item.locked}
          />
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
            min={-5000}
            disabled={item.locked}
          />
          <NumberField
            label="Z"
            value={item.z}
            onChange={(v) => update({ z: v })}
            min={-5000}
            disabled={item.locked}
          />
        </div>
        <div className="mt-2">
          <NumberField
            label="Hauteur"
            value={item.y}
            onChange={(v) => update({ y: v })}
            unit="cm"
            min={5}
            max={400}
            disabled={item.locked}
          />
        </div>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            className="flex-1 rounded-lg border border-[var(--border)] px-2 py-1.5 text-xs disabled:opacity-50"
            onClick={() => rotate(15)}
            disabled={item.locked}
          >
            Tourner 15°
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
