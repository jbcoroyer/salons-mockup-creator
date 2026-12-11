import { useEffect, useState, type ReactNode } from 'react'
import { getShowPreset, showPresetList } from '@/presets'
import {
  cotesConfirmationMessage,
  presetNeedsCotesConfirmation,
} from '@/lib/presetCotes'
import {
  BF_FOOTPRINTS,
  matchBfFootprint,
  OPEN_CORNER_OPTIONS,
  type OpenCorner,
} from '@/lib/standGeometry'
import type { ProjectMeta } from '@/lib/projectTypes'
import {
  createNewProject,
  listSavedProjects,
  loadProjectIntoStore,
} from '@/lib/persistence'
import { useEditorStore } from '@/store/editorStore'
import { NumberField } from './NumberField'

export function StandSetupPanel() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)
  const showUpperStructure = useEditorStore((s) => s.showUpperStructure)
  const projectName = useEditorStore((s) => s.projectName)
  const projectId = useEditorStore((s) => s.projectId)
  const setShowPreset = useEditorStore((s) => s.setShowPreset)
  const setBfFootprint = useEditorStore((s) => s.setBfFootprint)
  const setCustomAreaM2 = useEditorStore((s) => s.setCustomAreaM2)
  const setFloorWidth = useEditorStore((s) => s.setFloorWidth)
  const setFloorDepth = useEditorStore((s) => s.setFloorDepth)
  const setOpenCorner = useEditorStore((s) => s.setOpenCorner)
  const setProjectName = useEditorStore((s) => s.setProjectName)
  const toggleUpperStructure = useEditorStore((s) => s.toggleUpperStructure)
  const [projects, setProjects] = useState<ProjectMeta[]>([])
  const matched = matchBfFootprint(stand.widthAxis, stand.depthAxis)
  /** Mode perso explicite (même si L×P coïncide encore avec un preset BF). */
  const [forceCustom, setForceCustom] = useState(() => !matched)
  const isCustom = forceCustom || !matched
  const preset = getShowPreset(selectedPresetId)
  const cotesPending = preset ? presetNeedsCotesConfirmation(preset) : false

  const refreshProjects = () => {
    void listSavedProjects().then(setProjects)
  }

  useEffect(() => {
    refreshProjects()
  }, [projectId])

  useEffect(() => {
    if (!matched) setForceCustom(true)
  }, [matched])

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
        Pose ton sol, choisis l’ouverture, clique un mur pour le sculpter.
      </p>

      <div className="card-soft flex flex-col gap-3">
        <Field label="Projet">
          <input
            type="text"
            className="field-input w-full text-sm"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn-ghost text-xs"
            onClick={() => {
              void createNewProject().then(refreshProjects)
            }}
          >
            Nouveau
          </button>
        </div>
        {projects.length > 1 ? (
          <ul className="flex max-h-28 flex-col gap-1 overflow-auto">
            {projects.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={p.id === projectId}
                  className={[
                    'w-full truncate rounded-lg px-2 py-1.5 text-left text-xs',
                    p.id === projectId
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'hover:bg-[var(--bg-hover)]',
                  ].join(' ')}
                  onClick={() => {
                    void loadProjectIntoStore(p.id).then(refreshProjects)
                  }}
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="card-soft flex flex-col gap-3">
        <Field label="Ambiance salon">
          <select
            className="w-full text-sm"
            value={selectedPresetId}
            onChange={(e) => setShowPreset(e.target.value)}
          >
            {showPresetList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {presetNeedsCotesConfirmation(p) ? ' (cotes à confirmer)' : ''}
              </option>
            ))}
          </select>
        </Field>

        {cotesPending && preset ? (
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-950"
          >
            {cotesConfirmationMessage(preset)} Les hauteurs / épaisseurs
            restent des valeurs de travail tant que le guide BF n’est pas
            figé.
          </p>
        ) : null}

        <Field label="Format sol">
          <select
            className="w-full text-sm"
            value={
              isCustom
                ? 'custom'
                : `${matched!.widthCm}x${matched!.depthCm}`
            }
            onChange={(e) => {
              const v = e.target.value
              if (v === 'custom') {
                setForceCustom(true)
                return
              }
              const [w, d] = v.split('x').map(Number)
              if (w && d) {
                setForceCustom(false)
                setBfFootprint(w, d)
              }
            }}
          >
            <option value="custom">
              Personnalisé
              {!matched
                ? ` (${stand.widthAxis}×${stand.depthAxis} · ${areaM2} m²)`
                : ''}
            </option>
            {BF_FOOTPRINTS.map((f) => (
              <option
                key={`${f.widthCm}x${f.depthCm}`}
                value={`${f.widthCm}x${f.depthCm}`}
              >
                {f.label} ({f.areaM2} m²)
              </option>
            ))}
          </select>
        </Field>

        {isCustom ? (
          <div className="flex flex-col gap-3 rounded-lg bg-[var(--bg-app)] p-2.5">
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              Hors presets BF — ex. VIV Asia 16 m². Saisis la surface et/ou
              L × P.
            </p>
            <NumberField
              label="Surface"
              value={areaM2}
              onChange={setCustomAreaM2}
              unit="m²"
              min={1}
              hint="Ajuste L×P en conservant le ratio actuel"
            />
            <NumberField
              label="Largeur (axe)"
              value={stand.widthAxis}
              onChange={setFloorWidth}
              unit="cm"
              min={50}
            />
            <NumberField
              label="Profondeur (axe)"
              value={stand.depthAxis}
              onChange={setFloorDepth}
              unit="cm"
              min={50}
            />
          </div>
        ) : (
          <p className="text-[11px] text-[var(--text-muted)]">
            Formats Business France — défaut 6 × 3 m. Choisis Personnalisé
            pour une surface libre (m² ou L×P).
          </p>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
            Coin ouvert
          </legend>
          <div className="grid grid-cols-1 gap-1.5">
            {OPEN_CORNER_OPTIONS.map((opt) => {
              const active = openCorner === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOpenCorner(opt.id as OpenCorner)}
                  className={[
                    'rounded-lg px-2.5 py-2 text-left transition-colors',
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
                  ].join(' ')}
                >
                  <span className="block text-sm font-medium">{opt.label}</span>
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    {opt.hint}
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-[var(--bg-app)] px-2.5 py-2.5 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--accent)]"
            checked={showUpperStructure}
            onChange={toggleUpperStructure}
          />
          <span>
            <span className="font-medium text-[var(--text)]">Bandeau salon</span>
            <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
              Corniche, caissons, lumière — décor, non éditable
            </span>
          </span>
        </label>
      </div>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
        {label}
      </span>
      {children}
    </label>
  )
}
