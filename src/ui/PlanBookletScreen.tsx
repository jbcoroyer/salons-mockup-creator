import {
  ArrowLeft,
  FileText,
  FolderOpen,
  Loader2,
  MapPinned,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { useCallback, useRef, useState, type DragEvent } from 'react'
import {
  analyzePlanDocument,
  buildIslandScene,
  draftFromAnalysis,
  editDraftField,
  extractPlanPdf,
  missingLabelsFromDraft,
  newBoothId,
  newNeighborId,
  type DraftBooth,
  type DraftField,
  type DraftNeighbor,
  type PlanAnalysis,
  type PlanSheetDraft,
} from '@/lib/planBooklet'
import { IslandScene } from '@/scene/IslandScene'

type Props = {
  onBackToHub: () => void
}

const ACCEPT = 'application/pdf,.pdf'

function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  )
}

function OriginBadge({ field }: { field: DraftField }) {
  if (!field.value.trim()) {
    return (
      <span className="shrink-0 rounded-[var(--radius-pill)] bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--warning)]">
        à confirmer
      </span>
    )
  }
  if (field.origin === 'modifie') {
    return (
      <span className="shrink-0 rounded-[var(--radius-pill)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
        modifié
      </span>
    )
  }
  if (field.origin === 'confirme') {
    return (
      <span className="shrink-0 rounded-[var(--radius-pill)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
        confirmé
      </span>
    )
  }
  return (
    <span className="shrink-0 text-[11px] font-medium text-[var(--text-muted)]">
      lu
    </span>
  )
}

function EditableRow({
  id,
  label,
  field,
  onChange,
}: {
  id: string
  label: string
  field: DraftField
  onChange: (next: string) => void
}) {
  const empty = !field.value.trim()
  return (
    <div className="grid grid-cols-1 items-center gap-1.5 border-b border-[var(--border)]/70 py-2 last:border-b-0 sm:grid-cols-[minmax(8.5rem,11rem)_1fr_auto] sm:gap-3">
      <label htmlFor={id} className="text-[13px] text-[var(--text-muted)]">
        {label}
      </label>
      <input
        id={id}
        type="text"
        className={[
          'field-input w-full text-[14px]',
          empty ? 'border-[var(--warning-border)] bg-[var(--warning-soft)]/40' : '',
        ].join(' ')}
        value={field.value}
        placeholder="à confirmer"
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
      <OriginBadge field={field} />
    </div>
  )
}

/**
 * Étape 1 carnet de plan : déposer un PDF, identifier le salon, fiche IDENA
 * éditable. Aucune modélisation 3D. Aucune cote inventée.
 */
export function PlanBookletScreen({ onBackToHub }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<PlanAnalysis | null>(null)
  const [draft, setDraft] = useState<PlanSheetDraft | null>(null)

  const applyAnalysis = (next: PlanAnalysis | null) => {
    setAnalysis(next)
    setDraft(next ? draftFromAnalysis(next) : null)
  }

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
      const next = analyzePlanDocument(extracted)
      setAnalysis(next)
      setDraft(draftFromAnalysis(next))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Lecture du PDF impossible.'
      setError(message)
      applyAnalysis(null)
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

  const patch = (
    key: keyof Omit<PlanSheetDraft, 'neighbors' | 'booths'>,
    next: string,
  ) => {
    setDraft((cur) => {
      if (!cur) return cur
      return { ...cur, [key]: editDraftField(cur[key], next) }
    })
  }

  const patchBooth = (
    id: string,
    key: keyof Omit<DraftBooth, 'id' | 'isIdena' | 'pdfX' | 'pdfY'>,
    next: string,
  ) => {
    setDraft((cur) => {
      if (!cur) return cur
      return {
        ...cur,
        booths: cur.booths.map((b) => (b.id === id ? { ...b, [key]: next } : b)),
      }
    })
  }

  const patchNeighbor = (
    id: string,
    key: keyof Omit<DraftNeighbor, 'id'>,
    next: string,
  ) => {
    setDraft((cur) => {
      if (!cur) return cur
      return {
        ...cur,
        neighbors: cur.neighbors.map((n) =>
          n.id === id ? { ...n, [key]: next } : n,
        ),
      }
    })
  }

  const missing = draft ? missingLabelsFromDraft(draft) : []
  const islandModel = draft ? buildIslandScene(draft) : null
  const islandReady =
    islandModel != null &&
    islandModel.blockers.length === 0 &&
    islandModel.booths.length > 0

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
            Lire le PDF, corriger la fiche, voir l’îlot en 3D
          </p>
        </div>
        {analysis ? (
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="btn btn-outlined gap-2"
              title="Rétablir les valeurs lues dans le PDF"
              onClick={() => analysis && setDraft(draftFromAnalysis(analysis))}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden />
              <span className="hidden sm:inline">Rétablir la lecture</span>
            </button>
            <button
              type="button"
              className="btn btn-outlined gap-2"
              onClick={() => {
                applyAnalysis(null)
                setError(null)
              }}
            >
              Autre PDF
            </button>
          </div>
        ) : null}
      </header>

      <main
        className={[
          'relative z-10 mx-auto flex w-full flex-1 flex-col gap-4 px-5 py-6',
          analysis ? 'max-w-6xl' : 'max-w-3xl',
        ].join(' ')}
        onDragOver={(e) => {
          if (!analysis) e.preventDefault()
        }}
        onDrop={(e) => {
          if (analysis) return
          onDrop(e)
        }}
      >
        {!analysis || !draft ? (
          <>
            <section className="flex flex-col gap-2">
              <h1 className="text-[1.75rem] font-semibold tracking-tight text-[var(--text)]">
                Déposer un plan
              </h1>
              <p className="max-w-xl text-[14px] leading-relaxed text-[var(--text-muted)]">
                Glissez le carnet ou le plan du salon. L’outil lit ce qui est
                écrit, puis vous pouvez corriger la fiche et voir l’îlot. Rien
                n’est inventé.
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
              <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                Les champs sont modifiables. Un champ vide reste à confirmer :
                aucune cote n’est ajoutée toute seule.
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
              <EditableRow
                id="fiche-salon"
                label="Salon"
                field={draft.salon}
                onChange={(v) => patch('salon', v)}
              />
              <EditableRow
                id="fiche-annee"
                label="Année"
                field={draft.year}
                onChange={(v) => patch('year', v)}
              />
              <EditableRow
                id="fiche-hall-doc"
                label="Hall écrit"
                field={draft.hallDoc}
                onChange={(v) => patch('hallDoc', v)}
              />
            </section>

            <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] px-5 py-3.5 shadow-[var(--shadow-card)]">
              <div className="mb-2 flex items-center gap-2">
                <MapPinned
                  className="h-4 w-4 text-[var(--accent)]"
                  strokeWidth={1.85}
                  aria-hidden
                />
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  Fiche IDENA
                </h2>
              </div>

              {!analysis.idenaFound ? (
                <p className="mb-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
                  {analysis.kind === 'scan'
                    ? 'IDENA n’a pas pu être lu : le PDF est un scan. Vous pouvez saisir la fiche à la main.'
                    : 'IDENA n’apparaît pas dans le texte de ce PDF. Vous pouvez saisir la fiche à la main.'}
                </p>
              ) : analysis.sheet ? (
                <p className="mb-1 text-[13px] text-[var(--text-muted)]">
                  Nom lu :{' '}
                  <span className="font-medium text-[var(--text)]">
                    {analysis.sheet.companyName}
                  </span>
                </p>
              ) : null}

              <EditableRow
                id="fiche-hall-stand"
                label="Hall du stand"
                field={draft.hallStand}
                onChange={(v) => patch('hallStand', v)}
              />
              <EditableRow
                id="fiche-ilot"
                label="Îlot / emplacement"
                field={draft.island}
                onChange={(v) => patch('island', v)}
              />
              <EditableRow
                id="fiche-numero"
                label="Numéro de stand"
                field={draft.standNumber}
                onChange={(v) => patch('standNumber', v)}
              />
              <EditableRow
                id="fiche-surface"
                label="Surface"
                field={draft.area}
                onChange={(v) => patch('area', v)}
              />
              <EditableRow
                id="fiche-cotes"
                label="Cotes"
                field={draft.dimensions}
                onChange={(v) => patch('dimensions', v)}
              />
              <EditableRow
                id="fiche-unite"
                label="Unité des cotes"
                field={draft.unit}
                onChange={(v) => patch('unit', v)}
              />
              <EditableRow
                id="fiche-ouverts"
                label="Côtés ouverts"
                field={draft.openSides}
                onChange={(v) => patch('openSides', v)}
              />
              <EditableRow
                id="fiche-haut-cloison"
                label="Hauteur des cloisons"
                field={draft.partitionHeight}
                onChange={(v) => patch('partitionHeight', v)}
              />
              <EditableRow
                id="fiche-epaisseur"
                label="Épaisseur des cloisons"
                field={draft.partitionThickness}
                onChange={(v) => patch('partitionThickness', v)}
              />
              <EditableRow
                id="fiche-ilot-largeur"
                label="Largeur d’îlot"
                field={draft.islandWidth}
                onChange={(v) => patch('islandWidth', v)}
              />
              <EditableRow
                id="fiche-ilot-longueur"
                label="Longueur d’îlot"
                field={draft.islandDepth}
                onChange={(v) => patch('islandDepth', v)}
              />
              <EditableRow
                id="fiche-haut-hall"
                label="Hauteur de hall"
                field={draft.hallHeight}
                onChange={(v) => patch('hallHeight', v)}
              />
              <EditableRow
                id="fiche-haut-pavillon"
                label="Hauteur de pavillon"
                field={draft.pavilionHeight}
                onChange={(v) => patch('pavilionHeight', v)}
              />

              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[13px] text-[var(--text-muted)]">Voisins</p>
                  <button
                    type="button"
                    className="btn btn-outlined gap-1.5 !min-h-8 !px-3 !text-[12px]"
                    onClick={() =>
                      setDraft((cur) =>
                        cur
                          ? {
                              ...cur,
                              neighbors: [
                                ...cur.neighbors,
                                {
                                  id: newNeighborId(),
                                  name: '',
                                  relation: '',
                                  standNumber: '',
                                },
                              ],
                            }
                          : cur,
                      )
                    }
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                    Ajouter
                  </button>
                </div>

                {draft.neighbors.length === 0 ? (
                  <p className="rounded-[var(--radius-md)] bg-[var(--warning-soft)] px-3 py-2 text-[12px] font-medium text-[var(--warning)]">
                    Voisins à confirmer — ajoutez-les s’ils sont lisibles.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {draft.neighbors.map((n, i) => (
                      <li
                        key={n.id}
                        className="grid grid-cols-1 gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-app)] p-2.5 sm:grid-cols-[1fr_8rem_6.5rem_auto]"
                      >
                        <input
                          type="text"
                          className="field-input w-full text-[13px]"
                          aria-label={`Nom du voisin ${i + 1}`}
                          placeholder="Nom du voisin"
                          value={n.name}
                          onChange={(e) =>
                            patchNeighbor(n.id, 'name', e.target.value)
                          }
                        />
                        <input
                          type="text"
                          className="field-input w-full text-[13px]"
                          aria-label={`Position du voisin ${i + 1}`}
                          placeholder="Position"
                          value={n.relation}
                          onChange={(e) =>
                            patchNeighbor(n.id, 'relation', e.target.value)
                          }
                        />
                        <input
                          type="text"
                          className="field-input w-full text-[13px]"
                          aria-label={`N° du voisin ${i + 1}`}
                          placeholder="N°"
                          value={n.standNumber}
                          onChange={(e) =>
                            patchNeighbor(n.id, 'standNumber', e.target.value)
                          }
                        />
                        <button
                          type="button"
                          className="btn-icon"
                          title="Retirer ce voisin"
                          aria-label={`Retirer le voisin ${i + 1}`}
                          onClick={() =>
                            setDraft((cur) =>
                              cur
                                ? {
                                    ...cur,
                                    neighbors: cur.neighbors.filter(
                                      (x) => x.id !== n.id,
                                    ),
                                  }
                                : cur,
                            )
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] px-5 py-3.5 shadow-[var(--shadow-card)]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  Stands de l’îlot
                </h2>
                <button
                  type="button"
                  className="btn btn-outlined gap-1.5 !min-h-8 !px-3 !text-[12px]"
                  onClick={() =>
                    setDraft((cur) =>
                      cur
                        ? {
                            ...cur,
                            booths: [
                              ...cur.booths,
                              {
                                id: newBoothId(),
                                name: '',
                                isIdena: false,
                                area: '',
                                width: '',
                                depth: '',
                                pdfX: 0,
                                pdfY: 0,
                              },
                            ],
                          }
                        : cur,
                    )
                  }
                >
                  Ajouter
                </button>
              </div>
              <p className="mb-3 text-[12px] leading-relaxed text-[var(--text-muted)]">
                Largeur et profondeur restent vides si elles ne sont pas écrites
                à côté du stand. Un stand sans ces deux cotes n’est pas dessiné.
              </p>
              {draft.booths.length === 0 ? (
                <p className="rounded-[var(--radius-md)] bg-[var(--warning-soft)] px-3 py-2 text-[12px] font-medium text-[var(--warning)]">
                  Aucun stand d’îlot lu. Le stand IDENA sera placé seul si ses
                  cotes sont confirmées.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {draft.booths.map((b, i) => (
                    <li
                      key={b.id}
                      className="grid grid-cols-1 gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-app)] p-2.5 sm:grid-cols-[1.3fr_5.5rem_5rem_5rem]"
                    >
                      <input
                        type="text"
                        className="field-input w-full text-[13px]"
                        aria-label={`Nom du stand ${i + 1}`}
                        placeholder="Nom"
                        value={b.name}
                        onChange={(e) => patchBooth(b.id, 'name', e.target.value)}
                      />
                      <input
                        type="text"
                        className="field-input w-full text-[13px]"
                        aria-label={`Surface du stand ${i + 1}`}
                        placeholder="Surface"
                        value={b.area}
                        onChange={(e) => patchBooth(b.id, 'area', e.target.value)}
                      />
                      <input
                        type="text"
                        className="field-input w-full text-[13px]"
                        aria-label={`Largeur du stand ${i + 1}`}
                        placeholder="Largeur"
                        value={b.width}
                        onChange={(e) => patchBooth(b.id, 'width', e.target.value)}
                      />
                      <input
                        type="text"
                        className="field-input w-full text-[13px]"
                        aria-label={`Profondeur du stand ${i + 1}`}
                        placeholder="Prof."
                        value={b.depth}
                        onChange={(e) => patchBooth(b.id, 'depth', e.target.value)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              id="ilot-3d"
              className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] px-5 py-3.5 shadow-[var(--shadow-card)]"
            >
              <h2 className="text-[15px] font-semibold text-[var(--text)]">
                Îlot en 3D
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-muted)]">
                Seulement l’îlot du stand, avec les voisins dont les cotes sont
                connues. Pas le hall entier. Hauteur de hall absente : pas de
                plafond.
              </p>
              {islandModel && islandModel.blockers.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-1.5">
                  {islandModel.blockers.map((b) => (
                    <li
                      key={b}
                      className="rounded-[var(--radius-md)] bg-[var(--warning-soft)] px-3 py-2 text-[13px] text-[var(--text)]"
                    >
                      {b}
                    </li>
                  ))}
                </ul>
              ) : null}
              {islandReady && islandModel ? (
                <div className="mt-3 h-[28rem] overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-app)]">
                  <IslandScene model={islandModel} />
                </div>
              ) : (
                <p className="mt-3 text-[13px] text-[var(--text-muted)]">
                  L’îlot s’affiche dès que l’unité, les cotes, les côtés ouverts
                  et la hauteur des cloisons sont renseignés.
                </p>
              )}
              {islandModel && islandModel.pending.length > 0 ? (
                <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-muted)]">
                  Stands de l’îlot pas encore dessinés, cotes à confirmer :{' '}
                  {islandModel.pending.join(', ')}.
                </p>
              ) : null}
              {islandReady ? (
                <p className="mt-2 text-[12px] text-[var(--text-muted)]">
                  Les ouvertures des voisins ne sont pas écrites : leurs volumes
                  restent fermés. IDENA suit les côtés ouverts de la fiche.
                </p>
              ) : null}
            </section>

            {missing.length > 0 ? (
              <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                Champs à confirmer : {missing.join(', ')}. Aucune cote
                manquante n’a été complétée.
              </p>
            ) : (
              <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                Tous les champs de la fiche ont une valeur. Vous pouvez encore
                les modifier.
              </p>
            )}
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
