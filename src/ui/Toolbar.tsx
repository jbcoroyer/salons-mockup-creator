import {
  Box,
  Cloud,
  FolderOpen,
  Grid3x3,
  HardDrive,
  FilePlus2,
  ImageDown,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { getShowPreset } from '@/presets'
import { exportViewPng } from '@/lib/exportView'
import { presetNeedsCotesConfirmation } from '@/lib/presetCotes'
import { OPEN_CORNER_OPTIONS } from '@/lib/standGeometry'
import {
  createNewProject,
  exportProjectJsonFile,
  importProjectJsonFile,
  saveCurrentProject,
} from '@/lib/persistence'
import { isLocalOnlyStorage } from '@/lib/storage'
import {
  CAMERA_PRESET_OPTIONS,
  normalizeCameraMode,
} from '@/scene/cameraPresets'
import { useEditorStore } from '@/store/editorStore'

export function Toolbar() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)
  const cameraMode = useEditorStore((s) => s.cameraMode)
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const openCorner = useEditorStore((s) => s.openCorner)
  const projectName = useEditorStore((s) => s.projectName)
  const persistenceStatus = useEditorStore((s) => s.persistenceStatus)
  const toggleGrid = useEditorStore((s) => s.toggleGrid)
  const toggleAxes = useEditorStore((s) => s.toggleAxes)
  const setCameraMode = useEditorStore((s) => s.setCameraMode)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeCam = normalizeCameraMode(cameraMode)
  const preset = getShowPreset(selectedPresetId)
  const cornerLabel =
    OPEN_CORNER_OPTIONS.find((o) => o.id === openCorner)?.label ?? ''

  const temporal = useStore(useEditorStore.temporal)
  const canUndo = temporal.pastStates.length > 0
  const canRedo = temporal.futureStates.length > 0

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey
      if (!meta) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return
      }
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        useEditorStore.temporal.getState().undo()
      } else if (key === 'z' && e.shiftKey) {
        e.preventDefault()
        useEditorStore.temporal.getState().redo()
      } else if (key === 'y') {
        e.preventDefault()
        useEditorStore.temporal.getState().redo()
      } else if (key === 's') {
        e.preventDefault()
        void exportProjectJsonFile()
      } else if (key === 'o') {
        e.preventDefault()
        fileInputRef.current?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const localOnly = isLocalOnlyStorage()
  const cotesPending = preset ? presetNeedsCotesConfirmation(preset) : false

  const statusLabel =
    persistenceStatus === 'saving'
      ? 'Enregistrement…'
      : persistenceStatus === 'saved'
        ? 'Enregistré'
        : persistenceStatus === 'loading'
          ? 'Chargement…'
          : persistenceStatus === 'error'
            ? 'Hors sync'
            : 'Autosave'

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-panel)] px-3 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2 border-r border-[var(--border)] pr-3">
        <Box className="h-4 w-4 text-[var(--accent)]" aria-hidden />
        <span className="text-sm font-semibold tracking-tight text-[var(--text)]">
          Studio stand
        </span>
      </div>

      <span className="truncate text-xs text-[var(--text-muted)]">
        {projectName}
        {' · '}
        {preset?.name ?? 'Stand'}
        {' · '}
        {areaM2} m²
        {cornerLabel ? ` · ${cornerLabel}` : ''}
      </span>

      {cotesPending ? (
        <span className="hidden rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-900 sm:inline">
          Cotes à confirmer
        </span>
      ) : null}

      <div className="ml-auto flex items-center gap-1">
        {localOnly ? (
          <span
            className="mr-2 hidden items-center gap-1 rounded-md bg-[var(--bg-app)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] sm:inline-flex"
            title="IndexedDB + localStorage — export JSON disponible"
          >
            <HardDrive className="h-3 w-3" aria-hidden />
            Local uniquement
          </span>
        ) : (
          <span
            className={[
              'mr-2 hidden items-center gap-1 text-[10px] sm:inline-flex',
              persistenceStatus === 'error'
                ? 'text-[var(--danger)]'
                : 'text-[var(--text-muted)]',
            ].join(' ')}
            title="IndexedDB + Supabase"
          >
            <Cloud className="h-3 w-3" aria-hidden />
            {statusLabel}
          </span>
        )}
        {localOnly ? (
          <span
            className={[
              'mr-1 hidden text-[10px] sm:inline',
              persistenceStatus === 'error'
                ? 'text-[var(--danger)]'
                : 'text-[var(--text-muted)]',
            ].join(' ')}
          >
            {statusLabel}
          </span>
        ) : null}

        <ToolbarLabelButton
          label="Nouveau"
          title="Nouveau projet"
          onClick={() => {
            if (
              window.confirm(
                'Créer un nouveau projet ? Le projet actuel reste en autosave local.',
              )
            ) {
              void createNewProject()
            }
          }}
        >
          <FilePlus2 className="h-3.5 w-3.5" />
        </ToolbarLabelButton>
        <ToolbarLabelButton
          label="Ouvrir"
          title="Ouvrir un fichier JSON (⌘O)"
          onClick={() => fileInputRef.current?.click()}
        >
          <FolderOpen className="h-3.5 w-3.5" />
        </ToolbarLabelButton>
        <ToolbarLabelButton
          label="Enregistrer"
          title="Enregistrer en JSON + autosave (⌘S)"
          onClick={() => {
            void exportProjectJsonFile()
          }}
        >
          <Save className="h-3.5 w-3.5" />
        </ToolbarLabelButton>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json,.stand.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void importProjectJsonFile(f)
          }}
        />

        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        <ToolbarButton
          label="Annuler (⌘Z)"
          disabled={!canUndo}
          onClick={() => temporal.undo()}
        >
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Rétablir (⌘⇧Z)"
          disabled={!canRedo}
          onClick={() => temporal.redo()}
        >
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        <ToolbarButton label="Grille" active={showGrid} onClick={toggleGrid}>
          <Grid3x3 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Axes" active={showAxes} onClick={toggleAxes}>
          <span className="text-[10px] font-bold leading-none">XYZ</span>
        </ToolbarButton>
        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        <div
          className="hidden items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--bg-panel-elevated)] p-0.5 sm:flex"
          role="group"
          aria-label="Presets caméra"
        >
          {CAMERA_PRESET_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              title={`${opt.label} — ${opt.hint}`}
              aria-label={opt.label}
              aria-pressed={activeCam === opt.id}
              onClick={() => setCameraMode(opt.id)}
              className={[
                'rounded px-1.5 py-1 text-[10px] font-medium transition-colors',
                activeCam === opt.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <select
          className="field-input h-8 py-0 text-[11px] sm:hidden"
          aria-label="Preset caméra"
          value={activeCam}
          onChange={(e) =>
            setCameraMode(
              e.target.value as (typeof CAMERA_PRESET_OPTIONS)[number]['id'],
            )
          }
        >
          {CAMERA_PRESET_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
        <ToolbarLabelButton
          label="PNG"
          title="Exporter la vue en PNG"
          onClick={() => {
            const ok = exportViewPng({ filename: projectName })
            if (!ok) {
              window.alert(
                'Impossible de capturer la vue — attendez que la scène soit chargée.',
              )
            }
          }}
        >
          <ImageDown className="h-3.5 w-3.5" />
        </ToolbarLabelButton>
        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        <ToolbarButton
          label="Forcer l’autosave IndexedDB"
          onClick={() => {
            void saveCurrentProject()
          }}
        >
          <HardDrive className="h-4 w-4" />
        </ToolbarButton>
      </div>
    </header>
  )
}

function ToolbarButton({
  label,
  children,
  active,
  disabled,
  onClick,
}: {
  label: string
  children: ReactNode
  active?: boolean
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={[
        'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-[var(--text-muted)] transition-colors',
        active
          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
          : 'hover:bg-[var(--bg-hover)] hover:text-[var(--text)]',
        disabled
          ? 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-[var(--text-muted)]'
          : '',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

function ToolbarLabelButton({
  label,
  title,
  children,
  onClick,
}: {
  label: string
  title: string
  children: ReactNode
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-panel-elevated)] px-2 text-[11px] font-medium text-[var(--text)] shadow-[var(--shadow-soft)] transition-colors hover:bg-[var(--bg-hover)]"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
