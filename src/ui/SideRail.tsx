import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export type RailItem = {
  id: string
  /** Libellé court sous l’icône (shelf). */
  label: string
  /** Tooltip FR court. */
  tooltip: string
  icon: LucideIcon
  /** Point accent (ex. sélection active). */
  badge?: boolean
  disabled?: boolean
}

type Props = {
  items: RailItem[]
  activeId: string
  onSelect: (id: string) => void
  /** 'left' | 'right' — bordure du côté contenu. */
  edge?: 'left' | 'right'
  /** Libellé accessibilité du rail. */
  ariaLabel?: string
}

/**
 * Rail type « shelf » Chromebook / Material You :
 * un job par icône, filled si actif / outlined sinon, libellé lisible.
 */
export function SideRail({
  items,
  activeId,
  onSelect,
  edge = 'right',
  ariaLabel = 'Navigation panneau',
}: Props) {
  return (
    <nav
      className={[
        'rail-shelf flex w-[4.25rem] shrink-0 flex-col items-center gap-1.5 py-3',
        edge === 'right'
          ? 'border-r border-[var(--border)]'
          : 'border-l border-[var(--border)]',
      ].join(' ')}
      aria-label={ariaLabel}
    >
      {items.map(({ id, label, tooltip, icon: Icon, badge, disabled }) => {
        const active = activeId === id
        return (
          <button
            key={id}
            type="button"
            title={tooltip}
            aria-label={tooltip}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onSelect(id)}
            className={[
              'rail-item relative flex w-[3.6rem] flex-col items-center gap-1 px-1 py-2 disabled:opacity-35',
              active
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-muted)]',
            ].join(' ')}
          >
            <span
              className={[
                'flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] transition-[background,box-shadow] duration-150',
                active
                  ? 'bg-[var(--accent-soft)] shadow-[var(--shadow-soft)]'
                  : 'bg-transparent',
              ].join(' ')}
            >
              <Icon
                className="h-[1.2rem] w-[1.2rem] shrink-0"
                strokeWidth={active ? 2.15 : 1.65}
                fill={active ? 'currentColor' : 'none'}
                fillOpacity={active ? 0.22 : 0}
                aria-hidden
              />
            </span>
            <span
              className={[
                'max-w-full truncate text-center text-[10px] font-semibold leading-tight tracking-wide',
                active ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]',
              ].join(' ')}
            >
              {label}
            </span>
            {badge && !active ? (
              <span
                className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-shelf)]"
                aria-hidden
              />
            ) : null}
          </button>
        )
      })}
    </nav>
  )
}

type PaneProps = {
  title: string
  hint?: string
  children: ReactNode
}

/** En-tête + zone scrollable — surface panel Material You. */
export function SidePane({ title, hint, children }: PaneProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-panel)]">
      <div className="shrink-0 border-b border-[var(--border)] px-3.5 py-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-[var(--text)]">
          {title}
        </h2>
        {hint ? (
          <p className="mt-1 text-[12px] leading-snug text-[var(--text-muted)]">
            {hint}
          </p>
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto p-3.5">
        {children}
      </div>
    </div>
  )
}
