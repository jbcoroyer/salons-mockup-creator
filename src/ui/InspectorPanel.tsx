import { getShowPreset } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

export function InspectorPanel() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const preset = getShowPreset(selectedPresetId)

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
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{preset.name}</h3>
              <dl className="space-y-1.5 text-xs">
                <Row label="Ville" value={preset.city} />
                <Row label="Année" value={String(preset.year)} />
                <Row label="Moquette" value={preset.carpetColor} />
                <Row label="Matériau" value={preset.wallMaterial} />
              </dl>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Cloison de fond
              </h3>
              <dl className="space-y-1.5 text-xs">
                <Row label="Hauteur" value={`${preset.backWall.height} cm`} />
                <Row label="Épaisseur" value={`${preset.backWall.thickness} cm`} />
              </dl>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Cloison de séparation
              </h3>
              <dl className="space-y-1.5 text-xs">
                <Row label="Hauteur" value={`${preset.sideWall.height} cm`} />
                <Row label="Épaisseur" value={`${preset.sideWall.thickness} cm`} />
                {preset.sideWall.length != null ? (
                  <Row label="Longueur" value={`${preset.sideWall.length} cm`} />
                ) : null}
                {preset.sideWall.setbackFromAisle != null ? (
                  <Row
                    label="Retrait allée"
                    value={`${preset.sideWall.setbackFromAisle} cm`}
                  />
                ) : null}
              </dl>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Impression
              </h3>
              <dl className="space-y-1.5 text-xs">
                <Row label="H. max" value={`${preset.maxPrintHeight} cm`} />
                <Row label="Fond perdu" value={`${preset.bleedCm} cm`} />
              </dl>
            </section>
          </>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            Sélectionnez un élément dans la scène.
          </p>
        )}
      </div>
    </aside>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className="font-mono text-[var(--text)]">{value}</dd>
    </div>
  )
}
