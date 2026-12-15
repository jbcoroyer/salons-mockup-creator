import { useState } from 'react'
import {
  catalogLights,
  LIGHT_KIND_LABELS,
  getCatalogLight,
  kelvinLabel,
  type LightKind,
} from '@/catalog/lights'
import { LIGHT_DRAG_MIME } from '@/lib/assetDrag'
import type { PlacedLight } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { CollapsibleSection } from './CollapsibleSection'

const EMPTY: PlacedLight[] = []

const ORDER: LightKind[] = ['led', 'spot', 'recessed', 'pendant', 'wash']

/** Bibliothèque Lumières — glisser dans le volume stand. */
export function LightsPanel() {
  const lights = useEditorStore((s) => s.stand.lights ?? EMPTY)
  const selectedLightId = useEditorStore((s) => s.selectedLightId)
  const selectLight = useEditorStore((s) => s.selectLight)
  const dropLightInStand = useEditorStore((s) => s.dropLightInStand)
  const [openKind, setOpenKind] = useState<LightKind | 'placed'>('led')

  return (
    <div className="flex flex-col gap-2">
      <p className="px-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
        Glisse sur le sol · hauteur / intensité / chaleur dans
        l’inspecteur. Les LEDs de structure restent en fond.
      </p>

      {ORDER.map((kind) => {
        const items = catalogLights.filter((e) => e.kind === kind)
        if (items.length === 0) return null
        const open = openKind === kind
        return (
          <CollapsibleSection
            key={kind}
            title={LIGHT_KIND_LABELS[kind]}
            summary={`${items.length}`}
            open={open}
            onToggle={() => setOpenKind(open ? 'placed' : kind)}
          >
            <ul className="flex flex-col gap-1">
              {items.map((el) => (
                <li key={el.id}>
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(LIGHT_DRAG_MIME, el.id)
                      e.dataTransfer.effectAllowed = 'copy'
                    }}
                    onDoubleClick={() => dropLightInStand(el.id, 0, 0)}
                    title="Double-clic : placer au centre"
                    className="flex w-full cursor-grab flex-col rounded-lg bg-[var(--bg-app)] px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-hover)] active:cursor-grabbing"
                  >
                    <span className="text-xs font-medium text-[var(--text)]">
                      {el.label}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {el.defaultKelvin} K · {el.defaultIntensity}% · H{' '}
                      {el.defaultY} cm
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </CollapsibleSection>
        )
      })}

      {lights.length > 0 ? (
        <CollapsibleSection
          title="Sur le stand"
          summary={`${lights.length}`}
          open={openKind === 'placed'}
          onToggle={() =>
            setOpenKind(openKind === 'placed' ? 'led' : 'placed')
          }
        >
          <ul className="flex flex-col gap-1">
            {lights.map((it) => {
              const cat = getCatalogLight(it.catalogId)
              const active = it.id === selectedLightId
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    onClick={() => selectLight(it.id)}
                    className={[
                      'flex w-full flex-col rounded-lg px-2.5 py-2 text-left text-xs',
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <span className="font-medium">
                      {cat?.label ?? it.catalogId}
                    </span>
                    <span className="font-mono text-[10px] opacity-70">
                      {Math.round(it.x)}, {Math.round(it.y)},{' '}
                      {Math.round(it.z)} · {it.kelvin} K (
                      {kelvinLabel(it.kelvin)})
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </CollapsibleSection>
      ) : null}
    </div>
  )
}
