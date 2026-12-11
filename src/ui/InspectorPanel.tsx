import { useEffect, useState } from 'react'
import { getShowPreset } from '@/presets'
import { computeNetDimensions } from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'

export function InspectorPanel() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const stand = useEditorStore((s) => s.stand)
  const setWidthAxis = useEditorStore((s) => s.setWidthAxis)
  const setDepthAxis = useEditorStore((s) => s.setDepthAxis)
  const setBackWallHeight = useEditorStore((s) => s.setBackWallHeight)
  const setBackWallThickness = useEditorStore((s) => s.setBackWallThickness)
  const setSideWallHeight = useEditorStore((s) => s.setSideWallHeight)
  const setSideWallThickness = useEditorStore((s) => s.setSideWallThickness)

  const preset = getShowPreset(selectedPresetId)
  const { widthNet, depthNet } = computeNetDimensions(
    stand.widthAxis,
    stand.depthAxis,
    stand.walls,
  )

  const backWall = stand.walls.find((w) => w.side === 'back')
  const sideWall = stand.walls.find((w) => w.kind === 'side')
  const missingStructure =
    !backWall &&
    !sideWall &&
    (!preset?.backWall.height || !preset?.backWall.thickness)

  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg-panel)]">
      <div className="border-b border-[var(--border)] px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Inspecteur
        </h2>
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-auto p-3">
        {preset ? (
          <>
            <section className="space-y-1">
              <h3 className="text-sm font-medium">{preset.name}</h3>
              <p className="text-xs text-[var(--text-muted)]">
                {preset.city} · {preset.year}
                {preset.wallMaterial ? ` · ${preset.wallMaterial}` : ''}
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Emprise
              </h3>
              <NumberField
                label="Largeur axe"
                value={stand.widthAxis}
                onChange={setWidthAxis}
                unit="cm"
              />
              <NumberField
                label="Profondeur axe"
                value={stand.depthAxis}
                onChange={setDepthAxis}
                unit="cm"
              />
              <dl className="space-y-1.5 rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-xs">
                <Row label="Largeur nette" value={`${widthNet.toFixed(1)} cm`} />
                <Row label="Profondeur nette" value={`${depthNet.toFixed(1)} cm`} />
              </dl>
            </section>

            {missingStructure ? (
              <p className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-app)] px-3 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
                Cotes de cloisons non documentées pour ce salon — moquette
                seule. Compléter le preset quand les guides BF seront connus.
              </p>
            ) : null}

            {backWall ? (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Cloison de fond
                </h3>
                <NumberField
                  label="Hauteur"
                  value={backWall.height}
                  onChange={setBackWallHeight}
                  unit="cm"
                />
                <NumberField
                  label="Épaisseur"
                  value={backWall.thickness}
                  onChange={setBackWallThickness}
                  unit="cm"
                />
              </section>
            ) : null}

            {sideWall ? (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Cloison de séparation
                </h3>
                <NumberField
                  label="Hauteur"
                  value={sideWall.height}
                  onChange={setSideWallHeight}
                  unit="cm"
                />
                <NumberField
                  label="Épaisseur"
                  value={sideWall.thickness}
                  onChange={setSideWallThickness}
                  unit="cm"
                />
                {preset.sideWall.setbackFromAisle != null ? (
                  <Row
                    label="Retrait allée"
                    value={`${preset.sideWall.setbackFromAisle} cm`}
                  />
                ) : null}
              </section>
            ) : null}

            {preset.maxPrintHeight != null ? (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Impression
                </h3>
                <dl className="space-y-1.5 text-xs">
                  <Row label="H. max" value={`${preset.maxPrintHeight} cm`} />
                  <Row label="Fond perdu" value={`${preset.bleedCm} cm`} />
                </dl>
              </section>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">Aucun preset.</p>
        )}
      </div>
    </aside>
  )
}

/**
 * Champ numérique éditable : brouillon local pendant la saisie,
 * commit au blur / Entrée. Évite le reset curseur et le rejet
 * des valeurs intermédiaires (vide, « 3 » avant « 350 »).
 */
function NumberField({
  label,
  value,
  onChange,
  unit,
  min = 1,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  unit: string
  min?: number
}) {
  const [draft, setDraft] = useState(() => String(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) {
      setDraft(String(value))
    }
  }, [value, focused])

  const commit = () => {
    const normalized = draft.trim().replace(',', '.')
    const parsed = Number(normalized)
    if (normalized !== '' && Number.isFinite(parsed) && parsed >= min) {
      onChange(parsed)
      setDraft(String(parsed))
      return
    }
    setDraft(String(value))
  }

  return (
    <label className="flex items-center justify-between gap-2 text-xs">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="text"
          inputMode="decimal"
          className="w-20 text-right font-mono text-xs"
          value={draft}
          aria-label={label}
          onFocus={(e) => {
            setFocused(true)
            e.currentTarget.select()
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setFocused(false)
            commit()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur()
            }
            if (e.key === 'Escape') {
              setDraft(String(value))
              e.currentTarget.blur()
            }
          }}
        />
        <span className="w-6 text-[var(--text-muted)]">{unit}</span>
      </span>
    </label>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className="font-mono text-[var(--text)]">{value}</dd>
    </div>
  )
}
