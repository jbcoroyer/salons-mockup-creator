import { AlertTriangle, Trash2 } from 'lucide-react'
import type { PrintZone } from '@/presets'
import { isLowDpi, zoneDpi } from '@/lib/printZones'
import { useEditorStore } from '@/store/editorStore'
import { NumberField } from './NumberField'

export function ZoneInspector() {
  const selectedZone = useEditorStore((s) => s.selectedZone)
  const stand = useEditorStore((s) => s.stand)
  const assets = useEditorStore((s) => s.assets)
  const updateSelectedZone = useEditorStore((s) => s.updateSelectedZone)
  const removeSelectedZone = useEditorStore((s) => s.removeSelectedZone)

  if (!selectedZone) return null
  const wall = stand.walls.find((w) => w.id === selectedZone.wallId)
  const zone = wall?.printZones.find((z) => z.id === selectedZone.zoneId)
  if (!wall || !zone) return null

  const asset = zone.assetId ? assets[zone.assetId] : undefined
  const dpi = asset
    ? zoneDpi(zone, asset.originalWidth, asset.originalHeight)
    : null
  const low = dpi ? isLowDpi(dpi.dpi) : false

  return (
    <section className="card-soft flex flex-col gap-3 ring-2 ring-[var(--accent-soft)]">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text)]">
          Zone · {zone.label}
          {zone.kind === 'panel' ? (
            <span className="ml-2 text-[10px] font-normal text-[var(--text-muted)]">
              panneau fixe
            </span>
          ) : null}
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          Recadre le visuel · dimensions en cm
        </p>
        {zone.cropped ? (
          <p className="mt-1 rounded-md bg-orange-100 px-2 py-1 text-[11px] text-orange-800">
            Zone recadrée pour tenir dans la face imprimable.
          </p>
        ) : null}
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          Nom
        </span>
        <input
          type="text"
          className="field-input w-full text-sm"
          value={zone.label}
          onChange={(e) => updateSelectedZone({ label: e.target.value })}
        />
      </label>

      <NumberField
        label="Largeur"
        value={zone.width}
        onChange={(v) => updateSelectedZone({ width: v })}
        unit="cm"
        min={5}
      />
      <NumberField
        label="Hauteur"
        value={zone.height}
        onChange={(v) => updateSelectedZone({ height: v })}
        unit="cm"
        min={5}
      />
      <NumberField
        label="Pos. X"
        value={zone.x}
        onChange={(v) => updateSelectedZone({ x: v })}
        unit="cm"
        min={0}
      />
      <NumberField
        label="Pos. Y"
        value={zone.y}
        onChange={(v) => updateSelectedZone({ y: v })}
        unit="cm"
        min={0}
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          Ajustement
        </span>
        <div className="flex gap-1">
          {(['cover', 'contain', 'stretch'] as const).map((fit) => (
            <FitButton
              key={fit}
              fit={fit}
              active={zone.fit === fit}
              onClick={() => updateSelectedZone({ fit })}
            />
          ))}
        </div>
      </div>

      <NumberField
        label="Zoom"
        value={zone.scale}
        onChange={(v) => updateSelectedZone({ scale: v })}
        unit="×"
        min={0.2}
      />
      <NumberField
        label="Décalage H"
        value={zone.offset[0]}
        onChange={(v) =>
          updateSelectedZone({
            offset: [
              Math.min(1, Math.max(-1, v)),
              zone.offset[1],
            ] as [number, number],
          })
        }
        min={-1}
        hint="−1 à 1"
      />
      <NumberField
        label="Décalage V"
        value={zone.offset[1]}
        onChange={(v) =>
          updateSelectedZone({
            offset: [
              zone.offset[0],
              Math.min(1, Math.max(-1, v)),
            ] as [number, number],
          })
        }
        min={-1}
        hint="−1 à 1"
      />

      {asset && dpi ? (
        <div
          className={[
            'rounded-lg px-2.5 py-2 text-xs',
            low
              ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
              : 'bg-[var(--bg-app)] text-[var(--text-muted)]',
          ].join(' ')}
        >
          {low ? (
            <span className="inline-flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              DPI bas (~{Math.round(dpi.dpi)}). L’impression peut être floue —
              agrandis le fichier ou réduis la zone.
            </span>
          ) : (
            <span>
              Qualité ~{Math.round(dpi.dpi)} dpi · {asset.originalWidth}×
              {asset.originalHeight}px
            </span>
          )}
        </div>
      ) : (
        <p className="rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-xs text-[var(--text-muted)]">
          Dépose un PNG/JPG/PDF sur cette zone pour voir le rendu.
        </p>
      )}

      <button
        type="button"
        className="btn-danger mt-1 inline-flex items-center justify-center gap-2"
        onClick={removeSelectedZone}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        Supprimer la zone
      </button>
    </section>
  )
}

function FitButton({
  fit,
  active,
  onClick,
}: {
  fit: PrintZone['fit']
  active: boolean
  onClick: () => void
}) {
  const labels: Record<PrintZone['fit'], string> = {
    cover: 'Cover',
    contain: 'Contain',
    stretch: 'Étirer',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors',
        active
          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
          : 'bg-[var(--bg-app)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]',
      ].join(' ')}
    >
      {labels[fit]}
    </button>
  )
}
