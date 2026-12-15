import {
  Cloud,
  FolderOpen,
  HardDrive,
  Home,
  FilePlus2,
  ImageDown,
  Maximize2,
  Minimize2,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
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

function getFullscreenElement(): Element | null {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null
  }
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

async function requestAppFullscreen(el: HTMLElement): Promise<void> {
  const anyEl = el as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void
  }
  if (el.requestFullscreen) {
    await el.requestFullscreen()
    return
  }
  if (anyEl.webkitRequestFullscreen) {
    await anyEl.webkitRequestFullscreen()
  }
}

async function exitAppFullscreen(): Promise<void> {
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void
  }
  if (document.exitFullscreen) {
    await document.exitFullscreen()
    return
  }
  if (doc.webkitExitFullscreen) {
    await doc.webkitExitFullscreen()
  }
}

type ToolbarProps = {
  onBackToHub?: () => void
}

export function Toolbar({ onBackToHub }: ToolbarProps) {
  const showAxes = useEditorStore((s) => s.showAxes)
  const cameraMode = useEditorStore((s) => s.cameraMode)
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const openCorner = useEditorStore((s) => s.openCorner)
  const projectName = useEditorStore((s) => s.projectName)
  const persistenceStatus = useEditorStore((s) => s.persistenceStatus)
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

  const [isFullscreen, setIsFullscreen] = useState(false)

  const syncFullscreen = useCallback(() => {
    setIsFullscreen(Boolean(getFullscreenElement()))
  }, [])

  useEffect(() => {
    syncFullscreen()
    document.addEventListener('fullscreenchange', syncFullscreen)
    document.addEventListener('webkitfullscreenchange', syncFullscreen)
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen)
      document.removeEventListener('webkitfullscreenchange', syncFullscreen)
    }
  }, [syncFullscreen])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (getFullscreenElement()) {
        await exitAppFullscreen()
      } else {
        const root =
          (document.getElementById('root') as HTMLElement | null) ??
          document.documentElement
        await requestAppFullscreen(root)
      }
    } catch {
      // Navigateur / politique : ignore
    }
  }, [])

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
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[var(--border)] bg-[var(--bg-panel-elevated)] px-3 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2.5 border-r border-[var(--border)] pr-3">
        {onBackToHub ? (
          <ToolbarIconButton
            label="Accueil — projets"
            onClick={onBackToHub}
          >
            <Home className="h-4 w-4" strokeWidth={1.85} />
          </ToolbarIconButton>
        ) : null}
        <img
          src="/brand/logo-idena.svg"
          alt="IDENA"
          className="h-7 w-auto"
          width={103}
          height={28}
        />
        <span className="hidden text-[15px] font-semibold tracking-tight text-[var(--text)] sm:inline">
          Studio stand
        </span>
      </div>

      <span className="hidden min-w-0 max-w-[14rem] truncate text-[12px] text-[var(--text-muted)] xl:inline 2xl:max-w-[22rem]">
        {projectName}
        {' · '}
        {preset?.name ?? 'Stand'}
        {' · '}
        {areaM2} m²
        {cornerLabel ? ` · ${cornerLabel}` : ''}
      </span>

      {cotesPending ? (
        <span className="hidden rounded-[var(--radius-pill)] bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900 sm:inline">
          Cotes à confirmer
        </span>
      ) : null}

      <div className="ml-auto flex items-center gap-1">
        {localOnly ? (
          <span
            className="mr-1 hidden items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--bg-app)] px-2.5 py-1 text-[10px] font-medium text-[var(--text-muted)] 2xl:inline-flex"
            title={`Local · ${statusLabel}`}
          >
            <HardDrive className="h-3 w-3" aria-hidden />
            {statusLabel}
          </span>
        ) : (
          <span
            className={[
              'mr-1 hidden items-center gap-1 text-[10px] 2xl:inline-flex',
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

        <ToolbarGroupLabel>Fichier</ToolbarGroupLabel>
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
          <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.85} />
        </ToolbarLabelButton>
        <ToolbarLabelButton
          label="Ouvrir"
          title="Ouvrir un fichier JSON (⌘O)"
          onClick={() => fileInputRef.current?.click()}
        >
          <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.85} />
        </ToolbarLabelButton>
        <ToolbarLabelButton
          label="Enregistrer"
          title="Enregistrer en JSON + autosave (⌘S)"
          onClick={() => {
            void exportProjectJsonFile()
          }}
        >
          <Save className="h-3.5 w-3.5" strokeWidth={1.85} />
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

        <ToolbarDivider />
        <ToolbarGroupLabel>Historique</ToolbarGroupLabel>
        <ToolbarIconButton
          label="Annuler (⌘Z)"
          disabled={!canUndo}
          onClick={() => temporal.undo()}
        >
          <Undo2 className="h-4 w-4" strokeWidth={1.85} />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Rétablir (⌘⇧Z)"
          disabled={!canRedo}
          onClick={() => temporal.redo()}
        >
          <Redo2 className="h-4 w-4" strokeWidth={1.85} />
        </ToolbarIconButton>

        <ToolbarDivider />
        <ToolbarGroupLabel>Vue</ToolbarGroupLabel>
        <ToolbarIconButton
          label="Afficher les axes"
          active={showAxes}
          onClick={toggleAxes}
        >
          <span className="text-[10px] font-bold leading-none tracking-tight">
            XYZ
          </span>
        </ToolbarIconButton>
        <ToolbarIconButton
          label={
            isFullscreen
              ? 'Quitter le plein écran (Échap)'
              : 'Plein écran (Échap pour quitter)'
          }
          active={isFullscreen}
          onClick={() => {
            void toggleFullscreen()
          }}
        >
          {isFullscreen ? (
            <Minimize2
              className="h-4 w-4"
              strokeWidth={2.1}
              fill="currentColor"
              fillOpacity={0.2}
            />
          ) : (
            <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
          )}
        </ToolbarIconButton>

        <div
          className="ml-0.5 hidden items-center gap-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-shelf)] p-0.5 sm:flex"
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
                'toolbar-chip rounded-[var(--radius-pill)] px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
                activeCam === opt.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[var(--shadow-soft)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]',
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

        <ToolbarDivider />
        <ToolbarGroupLabel>Export</ToolbarGroupLabel>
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
          <ImageDown className="h-3.5 w-3.5" strokeWidth={1.85} />
        </ToolbarLabelButton>
        <ToolbarIconButton
          label="Forcer l’autosave IndexedDB"
          onClick={() => {
            void saveCurrentProject()
          }}
        >
          <HardDrive className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarIconButton>
      </div>
    </header>
  )
}

function ToolbarGroupLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mr-0.5 hidden select-none text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)] 2xl:inline">
      {children}
    </span>
  )
}

function ToolbarDivider() {
  return (
    <div
      className="mx-1 h-6 w-px shrink-0 bg-[var(--border)]"
      aria-hidden
    />
  )
}

function ToolbarIconButton({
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
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={[
        'toolbar-chip inline-flex h-9 min-w-9 items-center justify-center px-2 text-[var(--text-muted)]',
        active ? 'is-active' : '',
        disabled
          ? 'cursor-not-allowed opacity-40 hover:bg-transparent'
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
      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border)] bg-[var(--bg-panel)] px-2.5 text-[12px] font-semibold text-[var(--text)] shadow-[var(--shadow-soft)] transition-[background,border-color] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
