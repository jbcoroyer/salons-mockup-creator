import { ImagePlus, RefreshCw, Trash2, Upload } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { ASSET_DRAG_MIME } from '@/lib/assetDrag'
import { useImportProgress } from '@/lib/importProgress'
import { reoptimizeAsset, runVisualImport } from '@/lib/runVisualImport'
import { useEditorStore } from '@/store/editorStore'

export function VisualsPanel() {
  const assets = useEditorStore((s) => s.assets)
  const removeAsset = useEditorStore((s) => s.removeAsset)
  const markAssetNeedsReoptimize = useEditorStore(
    (s) => s.markAssetNeedsReoptimize,
  )
  const stand = useEditorStore((s) => s.stand)
  const selectedWallId = useEditorStore((s) => s.selectedWallId)
  const selectedZone = useEditorStore((s) => s.selectedZone)
  const addFullWallZone = useEditorStore((s) => s.addFullWallZone)
  const addRectZone = useEditorStore((s) => s.addRectZone)
  const assignAssetToZone = useEditorStore((s) => s.assignAssetToZone)
  const showBleedOverlay = useEditorStore((s) => s.showBleedOverlay)
  const toggleBleedOverlay = useEditorStore((s) => s.toggleBleedOverlay)
  const importOpen = useImportProgress((s) => s.open)

  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [reoptId, setReoptId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const reoptInputRef = useRef<HTMLInputElement>(null)

  const list = Object.values(assets).sort((a, b) => b.createdAt - a.createdAt)
  const wallId = selectedZone?.wallId ?? selectedWallId

  const ingestFiles = useCallback(
    async (files: FileList | File[]) => {
      setError(null)
      try {
        await runVisualImport(files, ({ asset }) => {
          const sel = useEditorStore.getState().selectedZone
          if (sel) {
            useEditorStore
              .getState()
              .assignAssetToZone(sel.wallId, sel.zoneId, asset.id)
          }
        })
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Import impossible')
      }
    },
    [],
  )

  const handleReoptimize = useCallback(
    async (assetId: string, file?: File) => {
      setError(null)
      setReoptId(assetId)
      try {
        await reoptimizeAsset(assetId, file)
        setReoptId(null)
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Réoptimisation impossible'
        if (msg.includes('Choisis')) {
          setError(msg)
          reoptInputRef.current?.click()
          // reoptId conservé pour le file picker
        } else {
          setError(msg)
          setReoptId(null)
        }
      }
    },
    [],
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
          {importOpen ? 'Import…' : 'Dépose PNG / JPG / PDF'}
        </p>
        <button
          type="button"
          className="btn-ghost text-xs"
          disabled={importOpen}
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
        <input
          ref={reoptInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            const id = reoptId
            e.target.value = ''
            if (f && id) void handleReoptimize(id, f).finally(() => setReoptId(null))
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
                  className={[
                    'pointer-events-none h-12 w-12 shrink-0 rounded-md object-cover',
                    asset.needsReoptimize ? 'ring-2 ring-[var(--danger)]' : '',
                  ].join(' ')}
                  onLoad={(e) => {
                    if (asset.needsReoptimize) return
                    const img = e.currentTarget
                    // Vignette noire détectée → proposer réoptimisation
                    const c = document.createElement('canvas')
                    c.width = 8
                    c.height = 8
                    const ctx = c.getContext('2d')
                    if (!ctx) return
                    ctx.drawImage(img, 0, 0, 8, 8)
                    const d = ctx.getImageData(0, 0, 8, 8).data
                    let dark = 0
                    for (let i = 0; i < d.length; i += 4) {
                      if (d[i]! < 14 && d[i + 1]! < 14 && d[i + 2]! < 14) dark += 1
                    }
                    if (dark > 48) markAssetNeedsReoptimize(asset.id, true)
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{asset.name}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {asset.originalWidth}×{asset.originalHeight}px
                    {asset.displayWidth
                      ? ` · aff. ${asset.displayWidth}×${asset.displayHeight}`
                      : ''}
                  </p>
                  {asset.needsReoptimize ? (
                    <button
                      type="button"
                      className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[var(--danger)] hover:underline"
                      disabled={importOpen}
                      onClick={() => void handleReoptimize(asset.id)}
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden />
                      Réoptimiser
                    </button>
                  ) : selectedZone ? (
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
                  title="Réoptimiser"
                  className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]"
                  disabled={importOpen}
                  onClick={() => void handleReoptimize(asset.id)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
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
              <span className="truncate font-medium">
                {z.label}
                {z.cropped ? (
                  <span className="ml-1 text-orange-700">(recadrée)</span>
                ) : null}
              </span>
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
