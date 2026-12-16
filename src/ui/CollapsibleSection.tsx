import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  title: string
  summary?: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}

/** Section locale repliable — densité Material You / Pixel (pas de labels UPPERCASE empilés). */
export function CollapsibleSection({
  title,
  summary,
  open,
  onToggle,
  children,
}: Props) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] shadow-[var(--shadow-soft)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--outline-focus)]"
      >
        <ChevronRight
          className={[
            'h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150',
            open ? 'rotate-90' : '',
          ].join(' ')}
          strokeWidth={2}
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold tracking-tight text-[var(--text)]">
            {title}
          </span>
          {!open && summary ? (
            <span className="mt-0.5 block truncate text-[11px] text-[var(--text-muted)]">
              {summary}
            </span>
          ) : null}
        </span>
      </button>
      {open ? (
        <div className="flex flex-col gap-2.5 border-t border-[var(--border)] px-3 py-3">
          {children}
        </div>
      ) : null}
    </div>
  )
}
