import * as pdfjs from 'pdfjs-dist'
import type { ImportProgressPayload } from '@/lib/importProgress'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

/** Côté long max pour la texture d’affichage HD. */
export const MAX_DISPLAY_PX = 4096
/** Cap raster PDF « original » (évite OOM sur plans énormes). */
const MAX_PDF_ORIGINAL_PX = 8192
const DISPLAY_JPEG_QUALITY = 0.94

export type LoadVisualOptions = {
  onProgress?: (payload: ImportProgressPayload) => void
}

function report(
  onProgress: LoadVisualOptions['onProgress'],
  payload: ImportProgressPayload,
) {
  onProgress?.(payload)
}

export type VisualAsset = {
  id: string
  name: string
  mime: string
  /** Clé stable fichier (évite les doublons à l’import). */
  sourceKey: string
  /** Pixels d’origine / raster PDF (calcul DPI). */
  originalWidth: number
  originalHeight: number
  /** Texture d’affichage (blob: ou data:, ≤ 4096 px). */
  displayUrl: string
  displayWidth: number
  displayHeight: number
  createdAt: number
}

/** Empreinte fichier pour dédupliquer les imports. */
export function fileSourceKey(file: File): string {
  return `${file.name}|${file.size}|${file.lastModified}`
}

export function findAssetBySourceKey(
  assets: Record<string, VisualAsset>,
  sourceKey: string,
): VisualAsset | undefined {
  return Object.values(assets).find((a) => a.sourceKey === sourceKey)
}

/** UUID v4 — requis pour les FK Supabase. */
function uid(_prefix?: string): string {
  return crypto.randomUUID()
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Impossible de lire l’image'))
    img.src = url
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = 'image/jpeg',
  quality = DISPLAY_JPEG_QUALITY,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Export preview impossible'))
        else resolve(blob)
      },
      type,
      quality,
    )
  })
}

/**
 * Redimensionne pour l’affichage 3D HD (max 4096 px côté long).
 * Retourne un blob URL + dimensions preview.
 */
async function resizeForDisplay(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
): Promise<{ url: string; width: number; height: number; blob: Blob }> {
  const maxSide = Math.max(srcW, srcH)
  const scale = maxSide > MAX_DISPLAY_PX ? MAX_DISPLAY_PX / maxSide : 1
  const width = Math.max(1, Math.round(srcW * scale))
  const height = Math.max(1, Math.round(srcH * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponible')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)
  const blob = await canvasToBlob(canvas)
  return { url: URL.createObjectURL(blob), width, height, blob }
}

async function fromRasterFile(
  file: File,
  onProgress?: LoadVisualOptions['onProgress'],
): Promise<VisualAsset> {
  report(onProgress, {
    phase: 'reading',
    filePercent: 15,
    detail: 'Lecture de l’image…',
  })
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImageFromUrl(objectUrl)
    report(onProgress, {
      phase: 'resize',
      filePercent: 55,
      detail: 'Optimisation HD…',
    })
    // Laisse l’UI peindre la modale avant le canvas sync
    await new Promise((r) => setTimeout(r, 0))
    const display = await resizeForDisplay(
      img,
      img.naturalWidth,
      img.naturalHeight,
    )
    report(onProgress, {
      phase: 'done',
      filePercent: 100,
      detail: 'Image prête',
    })
    return {
      id: uid('asset'),
      name: file.name,
      mime: file.type || 'image/*',
      sourceKey: fileSourceKey(file),
      originalWidth: img.naturalWidth,
      originalHeight: img.naturalHeight,
      displayUrl: display.url,
      displayWidth: display.width,
      displayHeight: display.height,
      createdAt: Date.now(),
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * PDF souvent énormes : rasterise la 1ʳᵉ page à haute rés (cap 8192),
 * garde ces dimensions comme « original » pour le DPI, puis produit
 * une preview HD ≤ 4096 pour la scène 3D.
 */
async function fromPdfFile(
  file: File,
  onProgress?: LoadVisualOptions['onProgress'],
): Promise<VisualAsset> {
  report(onProgress, {
    phase: 'reading',
    filePercent: 8,
    detail: 'Lecture du PDF…',
  })
  const data = await file.arrayBuffer()
  report(onProgress, {
    phase: 'pdf',
    filePercent: 25,
    detail: 'Ouverture PDF…',
  })
  const pdf = await pdfjs.getDocument({ data }).promise
  const page = await pdf.getPage(1)
  const base = page.getViewport({ scale: 1 })
  const baseLong = Math.max(base.width, base.height)

  // Scale pour un raster « original » dense (qualité impression / DPI)
  const originalScale = Math.min(MAX_PDF_ORIGINAL_PX / baseLong, 8)
  const originalViewport = page.getViewport({
    scale: Math.max(originalScale, 2),
  })

  report(onProgress, {
    phase: 'pdf',
    filePercent: 45,
    detail: 'Rasterisation 1ʳᵉ page…',
  })
  await new Promise((r) => setTimeout(r, 0))

  const originalCanvas = document.createElement('canvas')
  originalCanvas.width = Math.floor(originalViewport.width)
  originalCanvas.height = Math.floor(originalViewport.height)
  const octx = originalCanvas.getContext('2d')
  if (!octx) throw new Error('Canvas 2D indisponible')
  octx.imageSmoothingEnabled = true
  octx.imageSmoothingQuality = 'high'
  await page.render({
    canvasContext: octx,
    viewport: originalViewport,
  }).promise

  const originalWidth = originalCanvas.width
  const originalHeight = originalCanvas.height

  report(onProgress, {
    phase: 'resize',
    filePercent: 75,
    detail: 'Optimisation HD…',
  })
  await new Promise((r) => setTimeout(r, 0))

  const display = await resizeForDisplay(
    originalCanvas,
    originalWidth,
    originalHeight,
  )

  report(onProgress, {
    phase: 'done',
    filePercent: 100,
    detail: 'PDF prêt',
  })

  return {
    id: uid('asset'),
    name: file.name,
    mime: 'application/pdf',
    sourceKey: fileSourceKey(file),
    originalWidth,
    originalHeight,
    displayUrl: display.url,
    displayWidth: display.width,
    displayHeight: display.height,
    createdAt: Date.now(),
  }
}

const ACCEPTED = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]

export function isAcceptedVisual(file: File): boolean {
  const t = file.type.toLowerCase()
  if (ACCEPTED.includes(t)) return true
  const n = file.name.toLowerCase()
  return (
    n.endsWith('.png') ||
    n.endsWith('.jpg') ||
    n.endsWith('.jpeg') ||
    n.endsWith('.webp') ||
    n.endsWith('.pdf')
  )
}

/** Charge un PNG/JPG/WebP/PDF (1ʳᵉ page) en asset studio. */
export async function loadVisualAsset(
  file: File,
  options?: LoadVisualOptions,
): Promise<VisualAsset> {
  if (!isAcceptedVisual(file)) {
    throw new Error('Formats acceptés : PNG, JPG, PDF')
  }
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  return isPdf
    ? fromPdfFile(file, options?.onProgress)
    : fromRasterFile(file, options?.onProgress)
}

/**
 * Réutilise un asset déjà en bibliothèque (même fichier) au lieu de dupliquer.
 */
export async function ensureVisualAsset(
  file: File,
  assets: Record<string, VisualAsset>,
  options?: LoadVisualOptions,
): Promise<{ asset: VisualAsset; created: boolean }> {
  const key = fileSourceKey(file)
  const existing = findAssetBySourceKey(assets, key)
  if (existing) {
    report(options?.onProgress, {
      phase: 'dedupe',
      filePercent: 100,
      detail: 'Déjà en bibliothèque',
    })
    return { asset: existing, created: false }
  }
  const asset = await loadVisualAsset(file, options)
  return { asset, created: true }
}
