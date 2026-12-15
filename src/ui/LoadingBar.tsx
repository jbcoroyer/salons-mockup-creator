import { Loader2 } from 'lucide-react'
import {
  selectLoadingActive,
  selectLoadingPercent,
  selectLoadingPrimary,
  useAppLoading,
} from '@/lib/appLoading'

/**
 * Barre + pastille Material You clay FR — visible dès qu’une source
 * de chargement est active (hydrate, projet, scène/GLB).
 * Non bloquante (pointer-events-none) : l’UI reste lisible.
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
      className="pointer-events-none fixed inset-x-0 top-0 z-[60]"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={primary.label}
    >
      <div
        className="h-1 w-full overflow-hidden bg-[var(--accent-soft)]/90"
        aria-hidden
      >
        {determinate ? (
          <div
            className="h-full rounded-r-full bg-[var(--accent)] transition-[width] duration-200 ease-out"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="loading-bar-indeterminate h-full w-[36%] rounded-full bg-[var(--accent)]" />
        )}
      </div>

      <div className="mx-auto mt-3 flex w-fit max-w-[min(92vw,22rem)] items-center gap-2.5 rounded-[var(--radius-pill)] border border-[var(--border)] bg-[var(--bg-panel-elevated)]/95 px-3.5 py-2 shadow-[var(--shadow-card)] backdrop-blur-md">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]">
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-[var(--accent-text)]"
            aria-hidden
          />
        </span>
        <span className="min-w-0 truncate text-[12px] font-semibold tracking-tight text-[var(--text)]">
          {primary.label}
        </span>
        {determinate ? (
          <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--text-muted)]">
            {clamped}%
          </span>
        ) : null}
      </div>
    </div>
  )
}
