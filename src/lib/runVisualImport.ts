import {
  ensureVisualAsset,
  isAcceptedVisual,
  type VisualAsset,
} from '@/lib/assets'
import { useImportProgress } from '@/lib/importProgress'
import { projectRepository } from '@/lib/projectRepository'
import { useEditorStore } from '@/store/editorStore'

export type ImportResult = {
  asset: VisualAsset
  created: boolean
  file: File
}

export type ImportFailure = {
  file: File
  error: unknown
}

/**
 * Import multi-fichiers avec modale de progression (lecture / PDF / HD).
 * Un fichier en échec n’interrompt pas les autres.
 * Conserve le blob original en IndexedDB pour réoptimisation.
 */
export async function runVisualImport(
  files: FileList | File[],
  onEach?: (result: ImportResult) => void,
): Promise<ImportResult[]> {
  const arr = [...files].filter(isAcceptedVisual)
  if (arr.length === 0) {
    throw new Error('PNG, JPG ou PDF (1ʳᵉ page)')
  }

  const progress = useImportProgress.getState()
  const ensureAsset = useEditorStore.getState().ensureAsset
  progress.begin(arr.length)

  const results: ImportResult[] = []
  const failures: ImportFailure[] = []
  const snapshot = { ...useEditorStore.getState().assets }

  try {
    for (let i = 0; i < arr.length; i++) {
      const file = arr[i]!
      progress.setFile(i, file.name)
      try {
        const { asset, created } = await ensureVisualAsset(file, snapshot, {
          onProgress: (p) => useImportProgress.getState().update(p),
        })
        const stored = ensureAsset(asset)
        snapshot[stored.id] = stored
        // Preview + original pour réoptimisation ultérieure
        void projectRepository.saveAsset(stored, {
          originalFile: file,
          forcePreview: true,
        })
        const result = { asset: stored, created, file }
        results.push(result)
        onEach?.(result)
      } catch (err) {
        console.warn('[import] échec fichier (suite)', file.name, err)
        failures.push({ file, error: err })
        useImportProgress.getState().update({
          phase: 'done',
          filePercent: 100,
          detail: `Échec : ${file.name}`,
        })
      }
    }

    if (results.length === 0 && failures.length > 0) {
      const first = failures[0]!
      const msg =
        first.error instanceof Error
          ? first.error.message
          : 'Import impossible'
      throw new Error(msg)
    }

    return results
  } finally {
    await new Promise((r) => setTimeout(r, 180))
    useImportProgress.getState().finish()
  }
}

/**
 * Réoptimise un asset noir : original IndexedDB si dispo, sinon `file`.
 */
export async function reoptimizeAsset(
  assetId: string,
  file?: File,
): Promise<VisualAsset> {
  const { reoptimizeVisualAsset, loadVisualAsset } = await import('@/lib/assets')
  const state = useEditorStore.getState()
  const existing = state.assets[assetId]
  if (!existing) throw new Error('Asset introuvable')

  const progress = useImportProgress.getState()
  progress.begin(1)
  progress.setFile(0, existing.name)

  try {
    let source: File | null = file ?? null
    if (!source) {
      const blob = await projectRepository.loadAssetOriginal(assetId)
      if (blob) {
        source = new File([blob], existing.name, {
          type: existing.mime || blob.type || 'image/jpeg',
        })
      }
    }
    if (!source) {
      throw new Error('Choisis à nouveau le fichier pour réoptimiser')
    }

    const next = existing
      ? await reoptimizeVisualAsset(existing, source, {
          onProgress: (p) => useImportProgress.getState().update(p),
        })
      : await loadVisualAsset(source, {
          onProgress: (p) => useImportProgress.getState().update(p),
        })

    state.replaceAsset(next)
    await projectRepository.saveAsset(next, {
      originalFile: source,
      forcePreview: true,
    })
    return next
  } finally {
    await new Promise((r) => setTimeout(r, 120))
    useImportProgress.getState().finish()
  }
}
