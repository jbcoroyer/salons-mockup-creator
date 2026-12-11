import { Loader2 } from 'lucide-react'
import { useImportProgress } from '@/lib/importProgress'

/** Modale clay clair — progression import + optimisation HD. */
export function ImportProgressModal() {
  const open = useImportProgress((s) => s.open)
  const fileName = useImportProgress((s) => s.fileName)
  const fileIndex = useImportProgress((s) => s.fileIndex)
  const fileCount = useImportProgress((s) => s.fileCount)
  const detail = useImportProgress((s) => s.detail)
  const overallPercent = useImportProgress((s) => s.overallPercent)
  const filePercent = useImportProgress((s) => s.filePercent)

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2c261f]/25 p-4 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="import-progress-title"
      aria-busy="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-panel-elevated)] p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)]">
            <Loader2
              className="h-5 w-5 animate-spin text-[var(--accent-text)]"
              aria-hidden
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="import-progress-title"
              className="text-sm font-semibold text-[var(--text)]"
            >
              Import en cours
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {fileCount > 1
                ? `Fichier ${fileIndex + 1} / ${fileCount}`
                : 'Préparation du visuel'}
            </p>
          </div>
        </div>

        {fileName ? (
          <p
            className="mt-3 truncate rounded-lg bg-[var(--bg-app)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)]"
            title={fileName}
          >
            {fileName}
          </p>
        ) : null}

        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {detail}
        </p>

        <div className="mt-3 flex flex-col gap-2">
          <ProgressBar
            label="Fichier"
            percent={filePercent}
            tone="soft"
          />
          <ProgressBar
            label="Global"
            percent={overallPercent}
            tone="accent"
          />
        </div>

        <p className="mt-3 text-[10px] leading-relaxed text-[var(--text-muted)]">
          PDF → raster 1ʳᵉ page · images → preview HD ≤ 4096 px
        </p>
      </div>
    </div>
  )
}

function ProgressBar({
  label,
  percent,
  tone,
}: {
  label: string
  percent: number
  tone: 'soft' | 'accent'
}) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
        <span>{label}</span>
        <span className="font-mono">{clamped}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-hover)]">
        <div
          className={[
            'h-full rounded-full transition-[width] duration-200 ease-out',
            tone === 'accent'
              ? 'bg-[var(--accent)]'
              : 'bg-[var(--border-strong)]',
          ].join(' ')}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
