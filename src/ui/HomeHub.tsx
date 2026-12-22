import { FileText, FolderOpen, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getShowPreset } from '@/presets'
import type { ProjectMeta } from '@/lib/projectTypes'
import { useAppLoading } from '@/lib/appLoading'
import {
  createCahe0419CaseTestProject,
  createNewProject,
  deleteSavedProject,
  importProjectJsonFile,
  listSavedProjects,
  loadProjectIntoStore,
} from '@/lib/persistence'

const HUB_LIST_LOADING_ID = 'hub-projects'

type Props = {
  onOpenEditor: () => void
  onOpenPlanBooklet: () => void
}

function formatRelativeFr(ts: number): string {
  const diff = Date.now() - ts
  const min = Math.round(diff / 60_000)
  if (min < 1) return 'À l’instant'
  if (min < 60) return `Il y a ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `Il y a ${h} h`
  const d = Math.round(h / 24)
  if (d < 14) return `Il y a ${d} j`
  return new Date(ts).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Hub projets type Canva — Pixel OS Material You (blanc / near-white).
 * Un job : choisir ou créer un projet, puis entrer dans l’éditeur.
 */
export function HomeHub({ onOpenEditor, onOpenPlanBooklet }: Props) {
  const [projects, setProjects] = useState<ProjectMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const thumbUrlsRef = useRef<string[]>([])

  const refresh = useCallback(async () => {
    setLoading(true)
    useAppLoading
      .getState()
      .begin(HUB_LIST_LOADING_ID, 'hydrate', 'Chargement des projets…')
    try {
      for (const url of thumbUrlsRef.current) {
        URL.revokeObjectURL(url)
      }
      thumbUrlsRef.current = []
      const list = await listSavedProjects()
      thumbUrlsRef.current = list
        .map((p) => p.thumbnailUrl)
        .filter((u): u is string => Boolean(u))
      setProjects(list)
    } finally {
      useAppLoading.getState().end(HUB_LIST_LOADING_ID)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    return () => {
      for (const url of thumbUrlsRef.current) {
        URL.revokeObjectURL(url)
      }
      thumbUrlsRef.current = []
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const openProject = async (id: string) => {
    setBusyId(id)
    try {
      const ok = await loadProjectIntoStore(id)
      if (ok) onOpenEditor()
    } finally {
      setBusyId(null)
    }
  }

  const createBlank = async () => {
    setBusyId('new')
    try {
      await createNewProject()
      onOpenEditor()
    } finally {
      setBusyId(null)
    }
  }

  const createCaheCase = async () => {
    setBusyId('cahe')
    try {
      await createCahe0419CaseTestProject()
      onOpenEditor()
    } finally {
      setBusyId(null)
    }
  }

  const removeProject = async (id: string, name: string) => {
    if (
      !window.confirm(
        `Supprimer « ${name} » ? Cette action retire le projet du hub local.`,
      )
    ) {
      return
    }
    setBusyId(id)
    try {
      await deleteSavedProject(id)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-auto bg-[var(--bg-app)]">
      {/* Atmosphere Pixel — soft white / cool gray */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(120% 80% at 8% -8%, #e8f0fe 0%, transparent 50%), radial-gradient(90% 70% at 100% 0%, #f1f3f4 0%, transparent 48%), linear-gradient(180deg, #f8f9fa 0%, #f1f3f4 100%)',
        }}
      />

      <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-panel-elevated)]/95 px-5 py-3.5 backdrop-blur-md sm:gap-4">
        <div className="flex min-w-0 shrink-0 items-center gap-3.5 sm:gap-5">
          <img
            src="/brand/logo-idena.svg"
            alt="IDENA"
            className="h-8 w-auto shrink-0"
            width={118}
            height={32}
            draggable={false}
          />
          <div
            className="hidden h-8 w-px shrink-0 bg-[var(--border)] sm:block"
            aria-hidden
          />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-tight tracking-tight text-[var(--text)]">
              Studio stand
            </p>
            <p className="mt-0.5 hidden truncate text-[12px] leading-snug text-[var(--text-muted)] sm:block">
              Visualiseur 3D pour préparer les visuels de stand
            </p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="btn btn-outlined gap-2"
            title="Ouvrir un fichier JSON"
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderOpen className="h-4 w-4" strokeWidth={1.85} aria-hidden />
            <span className="hidden sm:inline">Ouvrir JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json,.stand.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              void (async () => {
                setBusyId('import')
                try {
                  await importProjectJsonFile(f)
                  onOpenEditor()
                } finally {
                  setBusyId(null)
                }
              })()
            }}
          />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-8 sm:py-10">
        <section className="flex flex-col gap-2">
          <h1 className="text-[1.75rem] font-semibold tracking-tight text-[var(--text)] sm:text-[2rem]">
            Vos projets
          </h1>
          <p className="max-w-xl text-[14px] leading-relaxed text-[var(--text-muted)]">
            Créez un stand à l’échelle, posez vos visuels, et regardez le rendu
            comme un visiteur.
          </p>
        </section>

        <section
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Actions et projets récents"
        >
          <button
            type="button"
            disabled={busyId === 'new'}
            onClick={() => void createBlank()}
            className="group flex min-h-[11.5rem] flex-col items-start justify-between rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-panel-elevated)]/90 p-5 text-left shadow-[var(--shadow-soft)] transition-[background,border-color,box-shadow,transform] duration-150 hover:border-[var(--accent)] hover:bg-[var(--accent-container)]/40 hover:shadow-[var(--shadow-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--outline-focus)] active:scale-[0.99] disabled:opacity-[var(--state-disabled)]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[var(--shadow-soft)] transition-transform duration-150 group-hover:scale-105">
              <Plus className="h-6 w-6" strokeWidth={2.2} aria-hidden />
            </span>
            <span>
              <span className="block text-[16px] font-semibold text-[var(--text)]">
                Créer de zéro
              </span>
              <span className="mt-1 block text-[13px] text-[var(--text-muted)]">
                Nouveau stand vide — sol, murs, ouverture
              </span>
            </span>
          </button>

          <button
            type="button"
            disabled={busyId === 'cahe'}
            onClick={() => void createCaheCase()}
            className="group flex min-h-[11.5rem] flex-col items-start justify-between rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--bg-panel-elevated)]/95 p-5 text-left shadow-[var(--shadow-soft)] transition-[background,border-color,box-shadow,transform] duration-150 hover:border-[var(--accent)] hover:bg-[var(--accent-container)]/35 hover:shadow-[var(--shadow-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--outline-focus)] active:scale-[0.99] disabled:opacity-[var(--state-disabled)]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[var(--shadow-soft)] transition-transform duration-150 group-hover:scale-105">
              <Sparkles className="h-6 w-6" strokeWidth={2} aria-hidden />
            </span>
            <span>
              <span className="block text-[16px] font-semibold text-[var(--text)]">
                Cas test CAHE 0419-1
              </span>
              <span className="mt-1 block text-[13px] text-[var(--text-muted)]">
                Stand IDENA ~18 m² — panneaux, TV, comptoir, table
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPlanBooklet}
            className="group flex min-h-[11.5rem] flex-col items-start justify-between rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--bg-panel-elevated)]/95 p-5 text-left shadow-[var(--shadow-soft)] transition-[background,border-color,box-shadow,transform] duration-150 hover:border-[var(--accent)] hover:bg-[var(--accent-container)]/35 hover:shadow-[var(--shadow-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--outline-focus)] active:scale-[0.99]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[var(--shadow-soft)] transition-transform duration-150 group-hover:scale-105">
              <FileText className="h-6 w-6" strokeWidth={1.85} aria-hidden />
            </span>
            <span>
              <span className="block text-[16px] font-semibold text-[var(--text)]">
                Lire un carnet de plan
              </span>
              <span className="mt-1 block text-[13px] text-[var(--text-muted)]">
                Déposer un PDF, identifier le salon, fiche IDENA
              </span>
            </span>
          </button>

          {loading ? (
            <div className="flex min-h-[11.5rem] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--bg-panel)]/80 text-[13px] text-[var(--text-muted)]">
              Chargement des projets…
            </div>
          ) : null}

          {!loading &&
            projects.map((p) => {
              const preset = getShowPreset(p.presetId)
              const busy = busyId === p.id
              return (
                <article
                  key={p.id}
                  className="group relative flex min-h-[11.5rem] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-150 hover:shadow-[var(--shadow-dialog)]"
                >
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void openProject(p.id)}
                    className="flex flex-1 flex-col items-stretch p-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--outline-focus)] disabled:opacity-[var(--state-disabled)]"
                  >
                    <div
                      className="relative h-[7.25rem] overflow-hidden bg-[linear-gradient(135deg,#d3e3fd_0%,#f8f9fa_48%,#e8f0fe_100%)]"
                      aria-hidden
                    >
                      {p.thumbnailUrl ? (
                        <img
                          src={p.thumbnailUrl}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          draggable={false}
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-1 px-3 text-center text-[11px] font-medium text-[var(--text-muted)]/80">
                          <span>Ouvrir une fois</span>
                          <span className="font-normal opacity-80">
                            pour générer l’aperçu 3D
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-1 px-4 py-3.5">
                      <span className="truncate text-[15px] font-semibold text-[var(--text)]">
                        {p.name || 'Sans nom'}
                      </span>
                      <span className="text-[12px] text-[var(--text-muted)]">
                        {preset?.name ?? 'Stand'}
                        {' · '}
                        {p.areaM2} m²
                      </span>
                      <span className="mt-auto pt-2 text-[11px] font-medium text-[var(--text-muted)]">
                        {formatRelativeFr(p.updatedAt)}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    title="Supprimer le projet"
                    aria-label={`Supprimer ${p.name || 'projet'}`}
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation()
                      void removeProject(p.id, p.name || 'Sans nom')
                    }}
                    className="btn-icon absolute right-2 top-2 bg-[var(--bg-panel-elevated)]/90 opacity-0 shadow-[var(--shadow-soft)] transition-opacity hover:!bg-[var(--danger-soft)] hover:!text-[var(--danger)] focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </article>
              )
            })}
        </section>

        {!loading && projects.length === 0 ? (
          <p className="rounded-[var(--radius-md)] bg-[var(--bg-panel)]/70 px-4 py-3 text-center text-[13px] text-[var(--text-muted)]">
            Aucun projet récent — commencez par « Créer de zéro ».
          </p>
        ) : null}
      </main>

      <footer className="relative z-10 shrink-0 border-t border-[var(--border)]/60 px-5 py-3 text-center text-[11px] text-[var(--text-muted)]">
        IDENA · Studio stand — outil interne de visualisation graphique
      </footer>
    </div>
  )
}
