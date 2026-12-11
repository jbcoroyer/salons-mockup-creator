import type { ReactNode } from 'react'
import { showPresetList } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { NumberField } from './NumberField'

export function StandSetupPanel() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const openCorner = useEditorStore((s) => s.openCorner)
  const setShowPreset = useEditorStore((s) => s.setShowPreset)
  const setAreaM2 = useEditorStore((s) => s.setAreaM2)
  const setOpenCorner = useEditorStore((s) => s.setOpenCorner)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
        Pose ton sol, ajuste les murs, clique un mur pour le sculpter.
      </p>

      <div className="card-soft flex flex-col gap-3">
        <Field label="Ambiance salon">
          <select
            className="w-full text-sm"
            value={selectedPresetId}
            onChange={(e) => setShowPreset(e.target.value)}
          >
            {showPresetList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <NumberField
          label="Surface"
          value={areaM2}
          onChange={setAreaM2}
          unit="m²"
          min={1}
          hint="Ex. 16 — le sol se met à jour, les murs suivent les bords."
        />

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-[var(--bg-app)] px-2.5 py-2.5 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--accent)]"
            checked={openCorner}
            onChange={(e) => setOpenCorner(e.target.checked)}
          />
          <span>
            <span className="font-medium text-[var(--text)]">Angle ouvert</span>
            <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
              Forme en L — un côté en plus s’ouvre sur l’allée
            </span>
          </span>
        </label>
      </div>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
        {label}
      </span>
      {children}
    </label>
  )
}
