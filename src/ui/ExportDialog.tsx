import { ImageDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import {
  DEFAULT_JPEG_QUALITY,
  EXPORT_MAX_LONG_EDGE,
  EXPORT_RESOLUTION_PRESETS,
  exportView,
  resolveExportSize,
  type ExportImageFormat,
  type ExportResolutionId,
} from '@/lib/exportView'
import { sceneBridge } from '@/scene/CameraBridge'

type ExportDialogProps = {
  open: boolean
  onClose: () => void
  projectName: string
}

/**
 * Dialogue export image — clay Material You / Pixel.
 * Résolution (1080p / 2K / 4K…) + format PNG ou JPEG.
 */
export function ExportDialog({
  open,
  onClose,
  projectName,
}: ExportDialogProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const [resolution, setResolution] = useState<ExportResolutionId>('2k')
  const [customLongEdge, setCustomLongEdge] = useState(2560)
  const [format, setFormat] = useState<ExportImageFormat>('png')
  const [jpegQuality, setJpegQuality] = useState(DEFAULT_JPEG_QUALITY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, busy])

  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLElement>('button, input, [tabindex]')
        ?.focus()
    }, 0)
    return () => window.clearTimeout(t)
  }, [open])

  if (!open) return null

  const canvas = sceneBridge.canvas
  const cssW = canvas?.clientWidth || canvas?.width || 1280
  const cssH = canvas?.clientHeight || canvas?.height || 720
  const preview = resolveExportSize(
    cssW,
    cssH,
    resolution,
    customLongEdge,
  )

  const runExport = () => {
    setBusy(true)
    setError(null)
    // Laisser peindre le feedback « Export… » avant le resize WebGL.
    window.requestAnimationFrame(() => {
      try {
        const ok = exportView({
          filename: projectName || 'stand-vue',
          resolution,
          customLongEdge:
            resolution === 'custom' ? customLongEdge : undefined,
          format,
          jpegQuality,
        })
        if (!ok) {
          setError(
            'Impossible de capturer la vue — attendez que la scène soit chargée.',
          )
          setBusy(false)
          return
        }
        setBusy(false)
        onClose()
      } catch {
        setError('L’export a échoué. Réessayez dans un instant.')
        setBusy(false)
      }
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2c261f]/25 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-panel-elevated)] shadow-[var(--shadow-card)]"
      >
        <div className="flex items-start gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)]">
            <ImageDown
              className="h-5 w-5 text-[var(--accent-text)]"
              strokeWidth={1.85}
              aria-hidden
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-sm font-semibold tracking-tight text-[var(--text)]"
            >
              Exporter l’image
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Choisissez la netteté et le format du rendu.
            </p>
          </div>
          <button
            type="button"
            title="Fermer"
            aria-label="Fermer"
            disabled={busy}
            onClick={onClose}
            className="toolbar-chip inline-flex h-8 w-8 items-center justify-center text-[var(--text-muted)] disabled:opacity-40"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex flex-col gap-5 px-5 py-4">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
              Résolution
            </legend>
            <div
              className="flex flex-wrap gap-1.5 rounded-[var(--radius-md)] bg-[var(--bg-shelf)] p-1.5"
              role="group"
              aria-label="Presets de résolution"
            >
              {EXPORT_RESOLUTION_PRESETS.map((preset) => {
                const active = resolution === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.hint}
                    aria-pressed={active}
                    disabled={busy}
                    onClick={() => {
                      setError(null)
                      setResolution(preset.id)
                    }}
                    className={[
                      'rounded-[var(--radius-pill)] px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[var(--shadow-soft)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]',
                    ].join(' ')}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
            {resolution === 'custom' ? (
              <label className="mt-3 flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Grand côté (px)
                </span>
                <input
                  type="number"
                  min={640}
                  max={EXPORT_MAX_LONG_EDGE}
                  step={64}
                  value={customLongEdge}
                  disabled={busy}
                  title={`Entre 640 et ${EXPORT_MAX_LONG_EDGE} px (plafond textures app)`}
                  aria-label="Largeur personnalisée en pixels"
                  className="field-input w-full font-mono text-sm"
                  onChange={(e) => {
                    const n = Number(e.target.value)
                    if (Number.isFinite(n)) setCustomLongEdge(n)
                  }}
                />
              </label>
            ) : null}
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Export prévu :{' '}
              <span className="font-mono font-medium text-[var(--text)]">
                {preview.width}×{preview.height}
              </span>{' '}
              px
              {resolution === '2k' ? ' — recommandé pour le stand' : ''}
            </p>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className="mb-2 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
              Format
            </legend>
            <div
              className="inline-flex gap-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-shelf)] p-0.5"
              role="group"
              aria-label="Format de fichier"
            >
              {(
                [
                  {
                    id: 'png' as const,
                    label: 'PNG',
                    title: 'Sans perte — idéale pour relecture et print soft',
                  },
                  {
                    id: 'jpeg' as const,
                    label: 'JPEG',
                    title: 'Plus léger — qualité réglable',
                  },
                ] as const
              ).map((opt) => {
                const active = format === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.title}
                    aria-pressed={active}
                    disabled={busy}
                    onClick={() => {
                      setError(null)
                      setFormat(opt.id)
                    }}
                    className={[
                      'rounded-[var(--radius-pill)] px-3.5 py-1.5 text-[12px] font-semibold transition-colors',
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[var(--shadow-soft)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {format === 'jpeg' ? (
              <label className="mt-3 flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                  <span title="Plus haut = plus net, fichier plus lourd">
                    Qualité JPEG
                  </span>
                  <span className="font-mono text-[var(--text)]">
                    {Math.round(jpegQuality * 100)} %
                  </span>
                </span>
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={1}
                  value={Math.round(jpegQuality * 100)}
                  disabled={busy}
                  title="Qualité JPEG (50–100 %)"
                  aria-label="Qualité JPEG"
                  className="w-full accent-[var(--accent)]"
                  onChange={(e) =>
                    setJpegQuality(Number(e.target.value) / 100)
                  }
                />
              </label>
            ) : null}
          </fieldset>

          {error ? (
            <p
              className="rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--bg-shelf)]/60 px-5 py-3">
          <button
            type="button"
            title="Annuler"
            disabled={busy}
            onClick={onClose}
            className="btn-ghost px-3.5 py-2 text-[12px] font-semibold disabled:opacity-40"
          >
            Annuler
          </button>
          <button
            type="button"
            title={`Exporter en ${format === 'jpeg' ? 'JPEG' : 'PNG'} (${preview.width}×${preview.height})`}
            disabled={busy}
            onClick={runExport}
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--accent)] px-4 py-2 text-[12px] font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-soft)] transition-opacity disabled:opacity-50"
          >
            <ImageDown className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            {busy ? 'Export…' : 'Exporter'}
          </button>
        </div>
      </div>
    </div>
  )
}
