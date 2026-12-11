import { Box, Cloud, Grid3x3, Redo2, Save, Undo2 } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { getShowPreset } from '@/presets'
import { OPEN_CORNER_OPTIONS } from '@/lib/standGeometry'
import { saveCurrentProject } from '@/lib/persistence'
import { cloudStorage } from '@/lib/storage'
import { useEditorStore } from '@/store/editorStore'

export function Toolbar() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const areaM2 = useEditorStore((s) => s.areaM2)
  const openCorner = useEditorStore((s) => s.openCorner)
  const projectName = useEditorStore((s) => s.projectName)
  const persistenceStatus = useEditorStore((s) => s.persistenceStatus)
  const toggleGrid = useEditorStore((s) => s.toggleGrid)
  const toggleAxes = useEditorStore((s) => s.toggleAxes)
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
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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

      <div className="ml-auto flex items-center gap-1">
        <span
          className={[
            'mr-2 hidden items-center gap-1 text-[10px] sm:inline-flex',
            persistenceStatus === 'error'
              ? 'text-[var(--danger)]'
              : 'text-[var(--text-muted)]',
          ].join(' ')}
          title={
            cloudStorage
              ? 'IndexedDB + Supabase'
              : 'IndexedDB local (pas de VITE_SUPABASE_*)'
          }
        >
          {cloudStorage ? <Cloud className="h-3 w-3" aria-hidden /> : null}
          {statusLabel}
        </span>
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
        <ToolbarButton
          label="Enregistrer maintenant"
          onClick={() => {
            void saveCurrentProject()
          }}
        >
          <Save className="h-4 w-4" />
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
