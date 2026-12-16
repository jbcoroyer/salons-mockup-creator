import {
  ChevronDown,
  Cloud,
  FolderOpen,
  HardDrive,
  Home,
  FilePlus2,
  Clapperboard,
  ImageDown,
  Maximize2,
  Minimize2,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useStore } from 'zustand'
import { getShowPreset } from '@/presets'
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
import { ExportDialog } from './ExportDialog'
import { OrbitVideoDialog } from './OrbitVideoDialog'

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

/**
 * Chrome éditeur — densité Material You / Pixel (clay clair).
 * Brand + titre document à gauche ; actions en chips sans labels empilés.
 * Nouveau / Ouvrir uniquement dans le menu Fichier (pas en barre permanente).
 */
export function Toolbar({ onBackToHub }: ToolbarProps) {
  const cameraMode = useEditorStore((s) => s.cameraMode)
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const openCorner = useEditorStore((s) => s.openCorner)
  const projectName = useEditorStore((s) => s.projectName)
  const persistenceStatus = useEditorStore((s) => s.persistenceStatus)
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
  const [exportOpen, setExportOpen] = useState(false)
  const [orbitVideoOpen, setOrbitVideoOpen] = useState(false)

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

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const createBlank = useCallback(() => {
    if (
      window.confirm(
        'Créer un nouveau projet ? Le projet actuel reste en autosave local.',
      )
    ) {
      void createNewProject()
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
        openFilePicker()
      } else if (key === 'n') {
        e.preventDefault()
        createBlank()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [createBlank, openFilePicker])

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

  const docMeta = [
    preset?.name ?? 'Stand',
    `${areaM2} m²`,
    cornerLabel || null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-panel-elevated)] px-3 shadow-[var(--shadow-soft)]">
      {/* Brand + titre document — shrink-0, gap généreux (barème Pixel) */}
      <div className="flex shrink-0 items-center gap-3">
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
          className="h-7 w-auto shrink-0"
          width={103}
          height={28}
          draggable={false}
        />
        <div
          className="ml-0.5 hidden h-7 w-px shrink-0 bg-[var(--border)] sm:block"
          aria-hidden
        />
        <div className="hidden min-w-0 flex-col justify-center gap-0.5 pl-0.5 sm:flex">
          <p className="max-w-[11rem] truncate text-[13px] font-semibold leading-none tracking-tight text-[var(--text)] lg:max-w-[15rem]">
            {projectName || 'Sans nom'}
          </p>
          <p className="max-w-[11rem] truncate text-[11px] leading-none text-[var(--text-muted)] lg:max-w-[15rem]">
            {docMeta}
          </p>
        </div>
      </div>

      {cotesPending ? (
        <span className="hidden shrink-0 rounded-[var(--radius-pill)] bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900 md:inline">
          Cotes à confirmer
        </span>
      ) : null}

      <div className="ml-auto flex min-w-0 items-center gap-1">
        <span
          className={[
            'mr-1 hidden shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--bg-shelf)] px-2.5 py-1 text-[10px] font-medium xl:inline-flex',
            persistenceStatus === 'error'
              ? 'text-[var(--danger)]'
              : 'text-[var(--text-muted)]',
          ].join(' ')}
          title={
            localOnly
              ? 'IndexedDB + localStorage (API cloud indisponible)'
              : 'Postgres cloud (/api/storage) + cache IndexedDB'
          }
        >
          {localOnly ? (
            <HardDrive className="h-3 w-3" aria-hidden />
          ) : (
            <Cloud className="h-3 w-3" aria-hidden />
          )}
          {localOnly ? `Local · ${statusLabel}` : `Cloud · ${statusLabel}`}
        </span>

        <FileMenu
          onNew={createBlank}
          onOpen={openFilePicker}
          onSave={() => {
            void exportProjectJsonFile()
          }}
        />

        <ToolbarChipButton
          label="Enregistrer"
          title="Enregistrer en JSON + autosave (⌘S)"
          onClick={() => {
            void exportProjectJsonFile()
          }}
        >
          <Save className="h-3.5 w-3.5" strokeWidth={1.85} />
        </ToolbarChipButton>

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
          className="ml-0.5 hidden items-center gap-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-shelf)] p-0.5 md:flex"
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
          className="field-input h-8 py-0 text-[11px] md:hidden"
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

        <ToolbarChipButton
          label="Export"
          title="Exporter l’image (résolution et format)"
          onClick={() => setExportOpen(true)}
        >
          <ImageDown className="h-3.5 w-3.5" strokeWidth={1.85} />
        </ToolbarChipButton>
        <ToolbarChipButton
          label="Vidéo"
          title="Vidéo orbit courte autour du stand"
          onClick={() => setOrbitVideoOpen(true)}
        >
          <Clapperboard className="h-3.5 w-3.5" strokeWidth={1.85} />
        </ToolbarChipButton>
        <ToolbarIconButton
          label="Forcer l’autosave IndexedDB"
          onClick={() => {
            void saveCurrentProject()
          }}
        >
          <HardDrive className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarIconButton>
      </div>

      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        projectName={projectName}
      />
      <OrbitVideoDialog
        open={orbitVideoOpen}
        onClose={() => setOrbitVideoOpen(false)}
        projectName={projectName}
      />
    </header>
  )
}

function FileMenu({
  onNew,
  onOpen,
  onSave,
}: {
  onNew: () => void
  onOpen: () => void
  onSave: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const run = (fn: () => void) => {
    setOpen(false)
    fn()
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        title="Menu Fichier"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={[
          'toolbar-chip inline-flex h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border)] bg-[var(--bg-panel)] px-3 text-[12px] font-semibold text-[var(--text)] shadow-[var(--shadow-soft)]',
          open ? 'is-active border-[var(--border-strong)]' : '',
        ].join(' ')}
      >
        Fichier
        <ChevronDown
          className={[
            'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150',
            open ? 'rotate-180' : '',
          ].join(' ')}
          strokeWidth={2.2}
          aria-hidden
        />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Fichier"
          className="absolute left-0 top-[calc(100%+6px)] z-50 min-w-[13.5rem] overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-panel-elevated)] py-1.5 shadow-[var(--shadow-card)]"
        >
          <FileMenuItem
            icon={<FilePlus2 className="h-4 w-4" strokeWidth={1.85} />}
            label="Nouveau projet"
            shortcut="⌘N"
            onClick={() => run(onNew)}
          />
          <FileMenuItem
            icon={<FolderOpen className="h-4 w-4" strokeWidth={1.85} />}
            label="Ouvrir…"
            shortcut="⌘O"
            onClick={() => run(onOpen)}
          />
          <div
            className="my-1.5 h-px bg-[var(--border)]"
            role="separator"
            aria-hidden
          />
          <FileMenuItem
            icon={<Save className="h-4 w-4" strokeWidth={1.85} />}
            label="Enregistrer"
            shortcut="⌘S"
            onClick={() => run(onSave)}
          />
        </div>
      ) : null}
    </div>
  )
}

function FileMenuItem({
  icon,
  label,
  shortcut,
  onClick,
}: {
  icon: ReactNode
  label: string
  shortcut?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-3.5 py-2 text-left text-[13px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg-hover)]"
    >
      <span className="text-[var(--text-muted)]" aria-hidden>
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      {shortcut ? (
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          {shortcut}
        </span>
      ) : null}
    </button>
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
        'toolbar-chip inline-flex h-9 min-w-9 shrink-0 items-center justify-center px-2 text-[var(--text-muted)]',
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

function ToolbarChipButton({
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
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border)] bg-[var(--bg-panel)] px-2.5 text-[12px] font-semibold text-[var(--text)] shadow-[var(--shadow-soft)] transition-[background,border-color] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
    >
      {children}
      <span className="hidden lg:inline">{label}</span>
    </button>
  )
}
