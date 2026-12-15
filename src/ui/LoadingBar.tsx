import { Loader2 } from 'lucide-react'
import {
  selectLoadingActive,
  selectLoadingPercent,
  selectLoadingPrimary,
  useAppLoading,
} from '@/lib/appLoading'

/**
 * Overlay Material You clay FR — centré H+V.
 * Visible dès qu’une source de chargement est active (hydrate, projet, scène/GLB).
 * pointer-events-none : n’empêche pas la lecture de l’UI derrière.
 */
export function LoadingBar() {
  const active = useAppLoading(selectLoadingActive)
  const primary = useAppLoading(selectLoadingPrimary)
  const percent = useAppLoading(selectLoadingPercent)

  if (!active || !primary) return null

  const determinate =
    typeof percent === 'number' && Number.isFinite(percent)
  const clamped = determinate
    ? Math.min(100, Math.max(0, percent))
    : 0

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={primary.label}
    >
      <div
        className="absolute inset-0 bg-[#2c261f]/22 backdrop-blur-[2px]"
        aria-hidden
      />

      <div className="relative w-full max-w-[min(92vw,20.5rem)] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-panel-elevated)]/96 px-5 py-4 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)]">
            <Loader2
              className="h-5 w-5 animate-spin text-[var(--accent-text)]"
              aria-hidden
            />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
              {primary.label}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {determinate
                ? `${clamped} % — veuillez patienter`
                : 'Veuillez patienter…'}
            </p>
          </div>
        </div>

        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--bg-hover)]"
          aria-hidden
        >
          {determinate ? (
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200 ease-out"
              style={{ width: `${clamped}%` }}
            />
          ) : (
            <div className="loading-bar-indeterminate h-full w-[36%] rounded-full bg-[var(--accent)]" />
          )}
        </div>
      </div>
    </div>
  )
}
