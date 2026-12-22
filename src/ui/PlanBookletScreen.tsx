import {
  ArrowLeft,
  FileText,
  FolderOpen,
  Loader2,
  MapPinned,
} from 'lucide-react'
import { useCallback, useRef, useState, type DragEvent } from 'react'
import {
  analyzePlanDocument,
  extractPlanPdf,
  type PlanAnalysis,
  type PlanField,
} from '@/lib/planBooklet'

type Props = {
  onBackToHub: () => void
}

const ACCEPT = 'application/pdf,.pdf'

function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  )
}

/** Affiche un nom lu en capitales de plan de façon plus lisible, sans changer le texte. */
function displayName(raw: string): string {
  if (raw !== raw.toUpperCase() || !/[A-ZÀ-Ÿ]/.test(raw)) return raw
  return raw
    .toLowerCase()
    .replace(/(^|[\s&'-])([a-zà-ÿ])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase())
}

function FieldValue({ field }: { field: PlanField }) {
  if (field.status === 'a-confirmer' || !field.value) {
    return (
      <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--warning-soft)] px-2 py-0.5 text-[12px] font-medium text-[var(--warning)]">
        à confirmer
      </span>
    )
  }
  return (
    <span className="text-[14px] font-medium text-[var(--text)]">{field.value}</span>
  )
}

function FieldRow({
  label,
  field,
}: {
  label: string
  field: PlanField
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[var(--border)]/70 py-1.5 last:border-b-0">
      <span className="text-[13px] text-[var(--text-muted)]">{label}</span>
      <div className="text-right">
        <FieldValue field={field} />
      </div>
    </div>
  )
}

/**
 * Étape 1 carnet de plan : déposer un PDF, identifier le salon, fiche IDENA.
 * Aucune modélisation 3D.
 */
export function PlanBookletScreen({ onBackToHub }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<PlanAnalysis | null>(null)

  const readFile = useCallback(async (file: File) => {
    if (!isPdfFile(file)) {
      setError('Déposez un fichier PDF de plan.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const buffer = await file.arrayBuffer()
      const extracted = await extractPlanPdf(buffer, file.name)
      setAnalysis(analyzePlanDocument(extracted))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Lecture du PDF impossible.'
      setError(message)
      setAnalysis(null)
    } finally {
      setBusy(false)
    }
  }, [])

  const onDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) void readFile(file)
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-auto bg-[var(--bg-app)]">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(120% 80% at 8% -8%, #e8f0fe 0%, transparent 50%), radial-gradient(90% 70% at 100% 0%, #f1f3f4 0%, transparent 48%), linear-gradient(180deg, #f8f9fa 0%, #f1f3f4 100%)',
        }}
      />

      <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-panel-elevated)]/95 px-5 py-3.5 backdrop-blur-md">
        <button
          type="button"
          className="btn-icon"
          title="Retour aux projets"
          aria-label="Retour aux projets"
          onClick={onBackToHub}
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.85} aria-hidden />
        </button>
        <img
          src="/brand/logo-idena.svg"
          alt="IDENA"
          className="h-8 w-auto shrink-0"
          width={118}
          height={32}
          draggable={false}
        />
        <div className="hidden h-8 w-px shrink-0 bg-[var(--border)] sm:block" aria-hidden />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-tight tracking-tight text-[var(--text)]">
            Carnet de plan
          </p>
          <p className="mt-0.5 hidden truncate text-[12px] leading-snug text-[var(--text-muted)] sm:block">
            Lire le PDF, trouver IDENA, afficher la fiche — sans 3D
          </p>
        </div>
        {analysis ? (
          <button
            type="button"
            className="btn btn-outlined ml-auto gap-2"
            onClick={() => {
              setAnalysis(null)
              setError(null)
            }}
          >
            Autre PDF
          </button>
        ) : null}
      </header>

      <main
        className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-5 py-6"
        onDragOver={(e) => {
          if (!analysis) e.preventDefault()
        }}
        onDrop={(e) => {
          if (analysis) return
          onDrop(e)
        }}
      >
        {!analysis ? (
          <>
            <section className="flex flex-col gap-2">
              <h1 className="text-[1.75rem] font-semibold tracking-tight text-[var(--text)]">
                Déposer un plan
              </h1>
              <p className="max-w-xl text-[14px] leading-relaxed text-[var(--text-muted)]">
                Glissez le carnet ou le plan du salon. L’outil lit ce qui est
                écrit : salon, année, hall, puis la fiche IDENA. Rien n’est
                inventé.
              </p>
            </section>

            <button
              type="button"
              disabled={busy}
              onDragEnter={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.stopPropagation()
                onDrop(e)
              }}
              onClick={() => inputRef.current?.click()}
              className={[
                'flex min-h-[14rem] flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-dashed px-6 py-10 text-center shadow-[var(--shadow-soft)] transition-[background,border-color] duration-150',
                dragOver
                  ? 'border-[var(--accent)] bg-[var(--accent-container)]/50'
                  : 'border-[var(--border-strong)] bg-[var(--bg-panel-elevated)]/95 hover:border-[var(--accent)] hover:bg-[var(--accent-container)]/30',
              ].join(' ')}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                {busy ? (
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
                ) : (
                  <FileText className="h-6 w-6" strokeWidth={1.85} aria-hidden />
                )}
              </span>
              <span className="text-[16px] font-semibold text-[var(--text)]">
                {busy ? 'Lecture du PDF…' : 'Déposer ou choisir un PDF'}
              </span>
              <span className="flex items-center gap-1.5 text-[13px] text-[var(--text-muted)]">
                <FolderOpen className="h-3.5 w-3.5" aria-hidden />
                Carnet coté, plan technique, schéma ou scan
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) void readFile(f)
              }}
            />
          </>
        ) : (
          <>
            <section className="flex flex-col gap-1">
              <h1 className="text-[1.5rem] font-semibold tracking-tight text-[var(--text)]">
                {analysis.fileName}
              </h1>
              <p className="text-[13px] text-[var(--text-muted)]">
                {analysis.pageCount} page{analysis.pageCount > 1 ? 's' : ''} ·{' '}
                {analysis.kindLabel}
              </p>
            </section>

            {analysis.warnings.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {analysis.warnings.map((w) => (
                  <li
                    key={w}
                    className="rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-4 py-2.5 text-[13px] text-[var(--text)]"
                  >
                    {w}
                  </li>
                ))}
              </ul>
            ) : null}

            <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] px-5 py-3.5 shadow-[var(--shadow-card)]">
              <h2 className="mb-1 text-[15px] font-semibold text-[var(--text)]">
                Document
              </h2>
              <FieldRow label="Salon" field={analysis.salon} />
              <FieldRow label="Année" field={analysis.year} />
              <FieldRow label="Hall écrit" field={analysis.hall} />
            </section>

            <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] px-5 py-3.5 shadow-[var(--shadow-card)]">
              <div className="mb-3 flex items-center gap-2">
                <MapPinned
                  className="h-4 w-4 text-[var(--accent)]"
                  strokeWidth={1.85}
                  aria-hidden
                />
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  Fiche IDENA
                </h2>
              </div>

              {!analysis.idenaFound || !analysis.sheet ? (
                <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                  {analysis.kind === 'scan'
                    ? 'IDENA n’a pas pu être lu : le PDF est un scan. Les informations restent à confirmer.'
                    : 'IDENA n’apparaît pas dans le texte de ce PDF.'}
                </p>
              ) : (
                <>
                  <FieldRow
                    label="Nom lu"
                    field={{
                      value: analysis.sheet.companyName,
                      status: 'lu',
                    }}
                  />
                  <FieldRow label="Hall du stand" field={analysis.sheet.hall} />
                  <FieldRow
                    label="Îlot / emplacement"
                    field={analysis.sheet.islandOrStand}
                  />
                  <FieldRow
                    label="Numéro de stand"
                    field={analysis.sheet.standNumber}
                  />
                  <FieldRow label="Surface" field={analysis.sheet.areaM2} />
                  <FieldRow
                    label="Cotes lues"
                    field={analysis.sheet.dimensions}
                  />
                  <FieldRow
                    label="Unité des cotes"
                    field={analysis.sheet.dimensionUnit}
                  />
                  <FieldRow
                    label="Côtés ouverts"
                    field={analysis.sheet.openSides}
                  />
                  <FieldRow
                    label="Hauteur de hall"
                    field={analysis.sheet.hallHeight}
                  />
                  <FieldRow
                    label="Hauteur de pavillon"
                    field={analysis.sheet.pavilionHeight}
                  />

                  <div className="mt-4">
                    <p className="mb-2 text-[13px] text-[var(--text-muted)]">
                      Voisins
                    </p>
                    {analysis.sheet.neighborsStatus === 'a-confirmer' ||
                    analysis.sheet.neighbors.length === 0 ? (
                      <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--warning-soft)] px-2 py-0.5 text-[12px] font-medium text-[var(--warning)]">
                        à confirmer
                      </span>
                    ) : (
                      <ul className="flex flex-col gap-1.5">
                        {analysis.sheet.neighbors.map((n) => (
                          <li
                            key={`${n.name}-${n.standNumber ?? ''}`}
                            className="text-[14px] text-[var(--text)]"
                          >
                            {displayName(n.name)}
                            {n.relation ? (
                              <span className="text-[var(--text-muted)]">
                                {' '}
                                · {n.relation}
                              </span>
                            ) : null}
                            {n.standNumber ? (
                              <span className="text-[var(--text-muted)]">
                                {' '}
                                · {n.standNumber}
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </section>

            {analysis.sheet && analysis.sheet.missingLabels.length > 0 ? (
              <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                Champs à confirmer : {analysis.sheet.missingLabels.join(', ')}.
                Aucune cote manquante n’a été complétée.
              </p>
            ) : null}
          </>
        )}

        {error ? (
          <p
            className="rounded-[var(--radius-md)] bg-[var(--danger-soft)] px-4 py-2.5 text-[13px] text-[var(--danger)]"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </main>
    </div>
  )
}
