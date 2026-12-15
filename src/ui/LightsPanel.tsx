import { LampCeiling, Lightbulb } from 'lucide-react'

/**
 * Bibliothèque Lumières — slot UI ready.
 * Catalogue / placement 3D : autre agent (LED, spots, intensité, chaleur).
 */
export function LightsPanel() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
        Ajoute des sources sur le stand (LED, spots…). Placement et réglages
        arrivent bientôt.
      </p>

      <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-app)] px-3.5 py-6 text-center">
        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
          <Lightbulb
            className="h-5 w-5"
            strokeWidth={1.85}
            fill="currentColor"
            fillOpacity={0.2}
            aria-hidden
          />
        </span>
        <p className="text-[13px] font-semibold text-[var(--text)]">
          Catalogue lumières
        </p>
        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
          Bandeaux LED, spots, plafonniers — à brancher
        </p>
      </div>

      <ul className="flex flex-col gap-1.5" aria-label="Types prévus">
        {(
          [
            { label: 'Bandeau LED', hint: 'Linéaire mur / corniche' },
            { label: 'Spot orientable', hint: 'Accent produit' },
            { label: 'Plafonnier soft', hint: 'Ambiance générale' },
          ] as const
        ).map((item) => (
          <li
            key={item.label}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 opacity-70"
          >
            <LampCeiling
              className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
              strokeWidth={1.75}
              aria-hidden
            />
            <span className="min-w-0">
              <span className="block text-[12px] font-medium text-[var(--text)]">
                {item.label}
              </span>
              <span className="block text-[11px] text-[var(--text-muted)]">
                {item.hint}
              </span>
            </span>
            <span className="ml-auto shrink-0 rounded-[var(--radius-pill)] bg-[var(--bg-shelf)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
              Bientôt
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
