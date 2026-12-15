import { Clapperboard, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import {
  ORBIT_DURATION_PRESETS,
  ORBIT_VIDEO_DEFAULT_DURATION_SEC,
  canRecordOrbitVideo,
  exportOrbitVideo,
  resolveOrbitVideoSize,
  type OrbitDurationId,
} from '@/lib/orbitVideo'
import { sceneBridge } from '@/scene/CameraBridge'

type OrbitVideoDialogProps = {
  open: boolean
  onClose: () => void
  projectName: string
}

/**
 * Dialogue export vidéo orbit — clay Material You / Pixel.
 * Tour caméra court autour du stand, téléchargement WebM/MP4.
 */
export function OrbitVideoDialog({
  open,
  onClose,
  projectName,
}: OrbitVideoDialogProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [durationId, setDurationId] = useState<OrbitDurationId>('6s')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const durationSec =
    ORBIT_DURATION_PRESETS.find((p) => p.id === durationId)?.seconds ??
    ORBIT_VIDEO_DEFAULT_DURATION_SEC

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
        ?.querySelector<HTMLElement>('button, [tabindex]')
        ?.focus()
    }, 0)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort()
      abortRef.current = null
    }
  }, [open])

  if (!open) return null

  const canvas = sceneBridge.canvas
  const cssW = canvas?.clientWidth || canvas?.width || 1280
  const cssH = canvas?.clientHeight || canvas?.height || 720
  const preview = resolveOrbitVideoSize(cssW, cssH, 1280)

  const runExport = () => {
    if (!canRecordOrbitVideo()) {
      setError(
        'Impossible d’enregistrer — attendez que la scène soit chargée, ou utilisez un navigateur récent (WebM).',
      )
      return
    }
    setBusy(true)
    setError(null)
    setProgress(0)
    const ac = new AbortController()
    abortRef.current = ac

    void (async () => {
      try {
        const ok = await exportOrbitVideo({
          filename: projectName || 'stand',
          durationSec,
          longEdge: 1280,
          signal: ac.signal,
          onProgress: (p) => setProgress(p),
        })
        if (!ok) {
          setError(
            'L’export vidéo a échoué. Réessayez une fois la scène bien affichée.',
          )
          setBusy(false)
          return
        }
        setBusy(false)
        setProgress(1)
        onClose()
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setBusy(false)
          setProgress(0)
          return
        }
        setError('L’export vidéo a échoué. Réessayez dans un instant.')
        setBusy(false)
      } finally {
        abortRef.current = null
      }
    })()
  }

  const cancelBusy = () => {
    abortRef.current?.abort()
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
            <Clapperboard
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
              Vidéo orbit
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Tour de caméra court autour du stand, puis téléchargement.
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
              Durée
            </legend>
            <div
              className="flex flex-wrap gap-1.5 rounded-[var(--radius-md)] bg-[var(--bg-shelf)] p-1.5"
              role="group"
              aria-label="Durée de la vidéo orbit"
            >
              {ORBIT_DURATION_PRESETS.map((preset) => {
                const active = durationId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.hint}
                    aria-pressed={active}
                    disabled={busy}
                    onClick={() => {
                      setError(null)
                      setDurationId(preset.id)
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
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Export prévu :{' '}
              <span className="font-mono font-medium text-[var(--text)]">
                {preview.width}×{preview.height}
              </span>{' '}
              px · ~{durationSec} s · WebM
              {durationId === '6s' ? ' — recommandé' : ''}
            </p>
          </fieldset>

          {busy ? (
            <div className="flex flex-col gap-2" aria-live="polite">
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                <span>Enregistrement du tour…</span>
                <span className="font-mono text-[var(--text)]">
                  {Math.round(progress * 100)} %
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--bg-shelf)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
                aria-label="Progression de l’enregistrement"
              >
                <div
                  className="h-full rounded-[var(--radius-pill)] bg-[var(--accent)] transition-[width] duration-100"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          ) : null}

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
          {busy ? (
            <button
              type="button"
              title="Annuler l’enregistrement"
              onClick={cancelBusy}
              className="btn-ghost px-3.5 py-2 text-[12px] font-semibold"
            >
              Annuler
            </button>
          ) : (
            <button
              type="button"
              title="Annuler"
              onClick={onClose}
              className="btn-ghost px-3.5 py-2 text-[12px] font-semibold"
            >
              Fermer
            </button>
          )}
          <button
            type="button"
            title={`Enregistrer une vidéo orbit de ${durationSec} s`}
            disabled={busy}
            onClick={runExport}
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--accent)] px-4 py-2 text-[12px] font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-soft)] transition-opacity disabled:opacity-50"
          >
            <Clapperboard className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            {busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  )
}
