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
import { listSavedProjects, loadProjectIntoStore } from '@/lib/persistence'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'
import { NumberField } from './NumberField'

type SectionId = 'projet' | 'salon' | 'format' | 'ouverture'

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
  const [forceCustom, setForceCustom] = useState(() => !matched)
  const isCustom = forceCustom || !matched
  const preset = getShowPreset(selectedPresetId)
  const cotesPending = preset ? presetNeedsCotesConfirmation(preset) : false

  const [openSection, setOpenSection] = useState<SectionId>('format')

  const refreshProjects = () => {
    void listSavedProjects().then(setProjects)
  }

  useEffect(() => {
    refreshProjects()
  }, [projectId])

  useEffect(() => {
    if (!matched) setForceCustom(true)
  }, [matched])

  const toggle = (id: SectionId) => {
    setOpenSection((cur) => (cur === id ? cur : id))
  }

  const cornerLabel =
    OPEN_CORNER_OPTIONS.find((o) => o.id === openCorner)?.label ?? ''

  return (
    <div className="flex flex-col gap-2">
      <CollapsibleSection
        title="Projet"
        summary={projectName || 'Sans nom'}
        open={openSection === 'projet'}
        onToggle={() => toggle('projet')}
      >
        <Field label="Nom du projet">
          <input
            type="text"
            className="field-input w-full text-sm"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />
        </Field>
        <CompanyNameField />
        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
          Fichier (nouveau, ouvrir, enregistrer) → barre du haut.
        </p>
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
                      : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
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
      </CollapsibleSection>

      <CollapsibleSection
        title="Salon"
        summary={preset?.name ?? selectedPresetId}
        open={openSection === 'salon'}
        onToggle={() => toggle('salon')}
      >
        <Field label="Ambiance">
          <select
            className="field-input w-full text-sm"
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
            {cotesConfirmationMessage(preset)}
          </p>
        ) : null}
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--accent)]"
            checked={showUpperStructure}
            onChange={toggleUpperStructure}
          />
          <span>
            <span className="font-medium">Bandeau salon</span>
            <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
              Corniche & lumières
            </span>
          </span>
        </label>
      </CollapsibleSection>

      <CollapsibleSection
        title="Format sol"
        summary={
          isCustom
            ? `${areaM2} m² · perso`
            : `${matched!.label} · ${matched!.areaM2} m²`
        }
        open={openSection === 'format'}
        onToggle={() => toggle('format')}
      >
        <Field label="Empreinte">
          <select
            className="field-input w-full text-sm"
            value={
              isCustom ? 'custom' : `${matched!.widthCm}x${matched!.depthCm}`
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
            <option value="custom">Personnalisé</option>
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
          <>
            <NumberField
              label="Surface"
              value={areaM2}
              onChange={setCustomAreaM2}
              unit="m²"
              min={1}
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
          </>
        ) : (
          <p className="text-[11px] text-[var(--text-muted)]">
            Formats Business France. Choisis Personnalisé pour une surface
            libre.
          </p>
        )}
      </CollapsibleSection>

      <CollapsibleSection
        title="Ouverture"
        summary={cornerLabel}
        open={openSection === 'ouverture'}
        onToggle={() => toggle('ouverture')}
      >
        <div className="flex flex-col gap-1">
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
      </CollapsibleSection>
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

/** Nom affiché sur la dalle — unique ici (plus dans l’inspecteur droit). */
function CompanyNameField() {
  const name = useEditorStore((s) => s.stand.company.name)
  const setCompanyName = useEditorStore((s) => s.setCompanyName)
  const [draft, setDraft] = useState(name)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(name)
  }, [name, focused])

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
        Nom sur la dalle
      </span>
      <input
        type="text"
        className="field-input w-full text-sm"
        value={draft}
        onFocus={(e) => {
          setFocused(true)
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setFocused(false)
          setCompanyName(draft)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
