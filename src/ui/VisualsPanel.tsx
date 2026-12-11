import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { ASSET_DRAG_MIME } from '@/lib/assetDrag'
import { ensureVisualAsset, isAcceptedVisual } from '@/lib/assets'
import { useEditorStore } from '@/store/editorStore'

export function VisualsPanel() {
  const assets = useEditorStore((s) => s.assets)
  const ensureAsset = useEditorStore((s) => s.ensureAsset)
  const removeAsset = useEditorStore((s) => s.removeAsset)
  const stand = useEditorStore((s) => s.stand)
  const selectedWallId = useEditorStore((s) => s.selectedWallId)
  const selectedZone = useEditorStore((s) => s.selectedZone)
  const addFullWallZone = useEditorStore((s) => s.addFullWallZone)
  const addRectZone = useEditorStore((s) => s.addRectZone)
  const assignAssetToZone = useEditorStore((s) => s.assignAssetToZone)
  const showBleedOverlay = useEditorStore((s) => s.showBleedOverlay)
  const toggleBleedOverlay = useEditorStore((s) => s.toggleBleedOverlay)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const list = Object.values(assets).sort((a, b) => b.createdAt - a.createdAt)
  const wallId = selectedZone?.wallId ?? selectedWallId

  const ingestFiles = useCallback(
    async (files: FileList | File[]) => {
      const arr = [...files].filter(isAcceptedVisual)
      if (arr.length === 0) {
        setError('PNG, JPG ou PDF (1ʳᵉ page)')
        return
      }
      setBusy(true)
      setError(null)
      try {
        const snapshot = { ...useEditorStore.getState().assets }
        for (const file of arr) {
          const { asset } = await ensureVisualAsset(file, snapshot)
          const stored = ensureAsset(asset)
          snapshot[stored.id] = stored
          if (selectedZone) {
            assignAssetToZone(
              selectedZone.wallId,
              selectedZone.zoneId,
              stored.id,
            )
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Import impossible')
      } finally {
        setBusy(false)
      }
    },
    [ensureAsset, assignAssetToZone, selectedZone],
  )

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text)]">Visuels</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
          Glisse une image sur un mur, ou importe-la ici puis pose-la.
        </p>
      </div>

      <div
        className={[
          'flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-3 py-6 text-center transition-colors',
          dragOver
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border)] bg-[var(--bg-app)]',
        ].join(' ')}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          void ingestFiles(e.dataTransfer.files)
        }}
      >
        <Upload className="h-6 w-6 text-[var(--accent)]" aria-hidden />
        <p className="text-sm text-[var(--text)]">
          {busy ? 'Import…' : 'Dépose PNG / JPG / PDF'}
        </p>
        <button
          type="button"
          className="btn-ghost text-xs"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          Choisir un fichier
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
          className="hidden"
          multiple
          onChange={(e) => {
            if (e.target.files) void ingestFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {error ? (
        <p className="rounded-lg bg-[var(--danger-soft)] px-2.5 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text)]">
        <input
          type="checkbox"
          checked={showBleedOverlay}
          onChange={toggleBleedOverlay}
          className="accent-[var(--accent)]"
        />
        Afficher le fond perdu
      </label>

      {wallId ? (
        <div className="flex flex-col gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Zones sur ce mur
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn-ghost text-xs"
              onClick={() => addFullWallZone(wallId)}
            >
              Mur entier
            </button>
            <button
              type="button"
              className="btn-ghost text-xs"
              onClick={() => addRectZone(wallId)}
            >
              + Rectangle
            </button>
          </div>
          <ZoneList wallId={wallId} />
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-app)] px-3 py-4 text-center text-xs leading-relaxed text-[var(--text-muted)]">
          Clique un mur, puis ajoute une zone
          <br />
          ou dépose directement un visuel dessus.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Bibliothèque ({list.length})
        </p>
        {list.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Aucun fichier encore.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {list.map((asset) => (
              <li
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(ASSET_DRAG_MIME, asset.id)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                className="card-soft flex cursor-grab items-center gap-2 !p-2 active:cursor-grabbing"
              >
                <img
                  src={asset.displayUrl}
                  alt=""
                  className="pointer-events-none h-12 w-12 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{asset.name}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {asset.originalWidth}×{asset.originalHeight}px
                  </p>
                  {selectedZone ? (
                    <button
                      type="button"
                      className="mt-1 text-[10px] font-medium text-[var(--accent-text)] hover:underline"
                      onClick={() =>
                        assignAssetToZone(
                          selectedZone.wallId,
                          selectedZone.zoneId,
                          asset.id,
                        )
                      }
                    >
                      Appliquer à la zone
                    </button>
                  ) : null}
                </div>
                <button
                  type="button"
                  title="Retirer"
                  className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  onClick={() => removeAsset(asset.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {stand.walls.every((w) => w.printZones.length === 0) && list.length > 0 ? (
        <p className="flex items-start gap-2 rounded-lg bg-[var(--accent-soft)]/60 px-2.5 py-2 text-xs text-[var(--accent-text)]">
          <ImagePlus className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Astuce : glisse un visuel depuis ton bureau directement sur un mur dans
          la vue 3D.
        </p>
      ) : null}
    </div>
  )
}

function ZoneList({ wallId }: { wallId: string }) {
  const wall = useEditorStore((s) => s.stand.walls.find((w) => w.id === wallId))
  const selectedZone = useEditorStore((s) => s.selectedZone)
  const selectZone = useEditorStore((s) => s.selectZone)
  const removeZone = useEditorStore((s) => s.removeZone)
  if (!wall || wall.printZones.length === 0) {
    return (
      <p className="text-xs text-[var(--text-muted)]">Pas encore de zone.</p>
    )
  }
  return (
    <ul className="flex flex-col gap-1">
      {wall.printZones.map((z) => {
        const active =
          selectedZone?.wallId === wallId && selectedZone.zoneId === z.id
        return (
          <li
            key={z.id}
            className={[
              'flex items-center gap-1 rounded-lg',
              active ? 'bg-[var(--accent-soft)]' : '',
            ].join(' ')}
          >
            <button
              type="button"
              onClick={() => selectZone({ wallId, zoneId: z.id })}
              className={[
                'flex min-w-0 flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                active
                  ? 'text-[var(--accent-text)]'
                  : 'hover:bg-[var(--bg-hover)]',
              ].join(' ')}
            >
              <span className="truncate font-medium">{z.label}</span>
              <span className="ml-2 shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                {Math.round(z.width)}×{Math.round(z.height)}
              </span>
            </button>
            <button
              type="button"
              title="Supprimer la zone (Suppr)"
              aria-label={`Supprimer ${z.label}`}
              className="mr-1 shrink-0 rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
              onClick={(e) => {
                e.stopPropagation()
                removeZone(wallId, z.id)
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
