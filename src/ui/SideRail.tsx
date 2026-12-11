import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export type RailItem = {
  id: string
  label: string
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
}

/** Rail d’icônes vertical — un outil actif à la fois. */
export function SideRail({ items, activeId, onSelect, edge = 'right' }: Props) {
  return (
    <nav
      className={[
        'flex w-12 shrink-0 flex-col items-center gap-1 bg-[var(--bg-panel)] py-2',
        edge === 'right'
          ? 'border-r border-[var(--border)]'
          : 'border-l border-[var(--border)]',
      ].join(' ')}
      aria-label="Navigation panneau"
    >
      {items.map(({ id, label, icon: Icon, badge, disabled }) => {
        const active = activeId === id
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onSelect(id)}
            className={[
              'relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors disabled:opacity-35',
              active
                ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]',
            ].join(' ')}
          >
            <Icon className="h-4.5 w-4.5 h-4 w-4" aria-hidden />
            {badge && !active ? (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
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

/** En-tête + zone scrollable d’un panneau latéral. */
export function SidePane({ title, hint, children }: PaneProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 border-b border-[var(--border)] px-3 py-2.5">
        <h2 className="text-sm font-semibold tracking-tight text-[var(--text)]">
          {title}
        </h2>
        {hint ? (
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
            {hint}
          </p>
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto p-3">
        {children}
      </div>
    </div>
  )
}
