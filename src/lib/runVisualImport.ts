import {
  ensureVisualAsset,
  isAcceptedVisual,
  type VisualAsset,
} from '@/lib/assets'
import { useImportProgress } from '@/lib/importProgress'
import { useEditorStore } from '@/store/editorStore'

export type ImportResult = {
  asset: VisualAsset
  created: boolean
  file: File
}

/**
 * Import multi-fichiers avec modale de progression (lecture / PDF / HD).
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
  const snapshot = { ...useEditorStore.getState().assets }

  try {
    for (let i = 0; i < arr.length; i++) {
      const file = arr[i]!
      progress.setFile(i, file.name)
      const { asset, created } = await ensureVisualAsset(file, snapshot, {
        onProgress: (p) => useImportProgress.getState().update(p),
      })
      const stored = ensureAsset(asset)
      snapshot[stored.id] = stored
      const result = { asset: stored, created, file }
      results.push(result)
      onEach?.(result)
    }
    return results
  } finally {
    // Court délai pour laisser voir 100 %
    await new Promise((r) => setTimeout(r, 180))
    useImportProgress.getState().finish()
  }
}
