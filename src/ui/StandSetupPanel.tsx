import type { ReactNode } from 'react'
import {
  showPresetList,
  type StandSize,
  type StandType,
} from '@/presets'
import { STAND_TYPE_LABELS } from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'

const SIZES: StandSize[] = [9, 18, 27, 36, 54, 72]
const TYPES: StandType[] = ['line', 'corner', 'peninsula', 'island']

export function StandSetupPanel() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const standSize = useEditorStore((s) => s.standSize)
  const standType = useEditorStore((s) => s.standType)
  const setShowPreset = useEditorStore((s) => s.setShowPreset)
  const setStandSize = useEditorStore((s) => s.setStandSize)
  const setStandType = useEditorStore((s) => s.setStandType)

  return (
    <div className="flex flex-col gap-3">
      <Field label="Salon">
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

      <Field label="Taille">
        <select
          className="w-full text-sm"
          value={standSize}
          onChange={(e) => setStandSize(Number(e.target.value) as StandSize)}
        >
          {SIZES.map((size) => (
            <option key={size} value={size}>
              {size} m²
            </option>
          ))}
        </select>
      </Field>

      <Field label="Type">
        <select
          className="w-full text-sm"
          value={standType}
          onChange={(e) => setStandType(e.target.value as StandType)}
        >
          {TYPES.map((type) => (
            <option key={type} value={type}>
              {STAND_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </Field>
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
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </span>
      {children}
    </label>
  )
}
