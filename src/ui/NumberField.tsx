import { useEffect, useState } from 'react'

type NumberFieldProps = {
  label: string
  value: number
  onChange: (v: number) => void
  unit?: string
  min?: number
  max?: number
  step?: number
  hint?: string
  disabled?: boolean
}

/**
 * Champ numérique studio : brouillon local, commit blur/Entrée,
 * sélection au focus pour remplacer facilement.
 */
export function NumberField({
  label,
  value,
  onChange,
  unit,
  min = 0,
  max,
  hint,
  disabled,
}: NumberFieldProps) {
  const [draft, setDraft] = useState(() => formatValue(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(formatValue(value))
  }, [value, focused])

  const commit = () => {
    const normalized = draft.trim().replace(',', '.')
    const parsed = Number(normalized)
    if (normalized !== '' && Number.isFinite(parsed) && parsed >= min) {
      const clamped = max != null ? Math.min(parsed, max) : parsed
      onChange(clamped)
      setDraft(formatValue(clamped))
      return
    }
    setDraft(formatValue(value))
  }

  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
        {label}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <input
          type="text"
          inputMode="decimal"
          disabled={disabled}
          className="field-input min-w-0 w-full flex-1 text-right font-mono text-sm disabled:opacity-50"
          value={draft}
          aria-label={label}
          onFocus={(e) => {
            setFocused(true)
            e.currentTarget.select()
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setFocused(false)
            commit()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setDraft(formatValue(value))
              e.currentTarget.blur()
            }
          }}
        />
        {unit ? (
          <span className="w-8 shrink-0 text-xs text-[var(--text-muted)]">
            {unit}
          </span>
        ) : null}
      </span>
      {hint ? (
        <span className="text-[10px] text-[var(--text-muted)]">{hint}</span>
      ) : null}
    </label>
  )
}

function formatValue(value: number): string {
  if (!Number.isFinite(value)) return ''
  if (Number.isInteger(value)) return String(value)
  const rounded = Math.round(value * 100) / 100
  return String(rounded)
}
