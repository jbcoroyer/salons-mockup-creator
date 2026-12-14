import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  title: string
  summary?: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}

/** Section locale repliable dans un panneau (ex. Cadres, Projet…). */
export function CollapsibleSection({
  title,
  summary,
  open,
  onToggle,
  children,
}: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-panel-elevated)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-2.5 py-2 text-left hover:bg-[var(--bg-hover)]"
      >
        <ChevronRight
          className={[
            'h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform',
            open ? 'rotate-90' : '',
          ].join(' ')}
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text)]">
            {title}
          </span>
          {!open && summary ? (
            <span className="block truncate text-[10px] text-[var(--text-muted)]">
              {summary}
            </span>
          ) : null}
        </span>
      </button>
      {open ? (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] px-2.5 py-2.5">
          {children}
        </div>
      ) : null}
    </div>
  )
}
