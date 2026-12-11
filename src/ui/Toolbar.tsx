import { Box, Grid3x3, Redo2, Save, Undo2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEditorStore } from '@/store/editorStore'
import { getShowPreset } from '@/presets'
import { STAND_TYPE_LABELS } from '@/lib/standGeometry'

export function Toolbar() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId)
  const standSize = useEditorStore((s) => s.standSize)
  const standType = useEditorStore((s) => s.standType)
  const toggleGrid = useEditorStore((s) => s.toggleGrid)
  const toggleAxes = useEditorStore((s) => s.toggleAxes)
  const preset = getShowPreset(selectedPresetId)

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-panel)] px-3 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2 border-r border-[var(--border)] pr-3">
        <Box className="h-4 w-4 text-[var(--accent)]" aria-hidden />
        <span className="text-sm font-semibold tracking-tight text-[var(--text)]">
          Simulateur de stands
        </span>
      </div>

      <span className="truncate text-xs text-[var(--text-muted)]">
        {preset
          ? `${preset.name} · ${standSize} m² · ${STAND_TYPE_LABELS[standType]}`
          : 'Aucun preset'}
      </span>

      <div className="ml-auto flex items-center gap-1">
        <ToolbarButton label="Annuler" disabled>
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Rétablir" disabled>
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
        <ToolbarButton label="Enregistrer" disabled>
          <Save className="h-4 w-4" />
        </ToolbarButton>
      </div>
    </header>
  )
}

type ToolbarButtonProps = {
  label: string
  children: ReactNode
  active?: boolean
  disabled?: boolean
  onClick?: () => void
}

function ToolbarButton({
  label,
  children,
  active,
  disabled,
  onClick,
}: ToolbarButtonProps) {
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
