import * as pdfjs from 'pdfjs-dist'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const MAX_DISPLAY = 4096

export type VisualAsset = {
  id: string
  name: string
  mime: string
  /** Clé stable fichier (évite les doublons à l’import). */
  sourceKey: string
  /** Pixels d’origine (calcul DPI). */
  originalWidth: number
  originalHeight: number
  /** Texture d’affichage (≤ 4096 px). */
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

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Impossible de lire l’image'))
    img.src = url
  })
}

/** Redimensionne pour l’affichage 3D (max 4096) tout en gardant le ratio. */
function resizeForDisplay(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
): { url: string; width: number; height: number } {
  const maxSide = Math.max(srcW, srcH)
  const scale = maxSide > MAX_DISPLAY ? MAX_DISPLAY / maxSide : 1
  const width = Math.max(1, Math.round(srcW * scale))
  const height = Math.max(1, Math.round(srcH * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponible')
  ctx.drawImage(source, 0, 0, width, height)
  return { url: canvas.toDataURL('image/jpeg', 0.92), width, height }
}

async function fromRasterFile(file: File): Promise<VisualAsset> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImageFromUrl(objectUrl)
    const display = resizeForDisplay(img, img.naturalWidth, img.naturalHeight)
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

async function fromPdfFile(file: File): Promise<VisualAsset> {
  const data = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data }).promise
  const page = await pdf.getPage(1)
  const base = page.getViewport({ scale: 1 })
  // Rendu haute rés pour garder un bon DPI d’origine
  const target = Math.min(MAX_DISPLAY / Math.max(base.width, base.height), 3)
  const viewport = page.getViewport({ scale: Math.max(target, 1.5) })
  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponible')
  await page.render({ canvasContext: ctx, viewport }).promise
  const display = resizeForDisplay(canvas, canvas.width, canvas.height)
  return {
    id: uid('asset'),
    name: file.name,
    mime: 'application/pdf',
    sourceKey: fileSourceKey(file),
    originalWidth: canvas.width,
    originalHeight: canvas.height,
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
export async function loadVisualAsset(file: File): Promise<VisualAsset> {
  if (!isAcceptedVisual(file)) {
    throw new Error('Formats acceptés : PNG, JPG, PDF')
  }
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  return isPdf ? fromPdfFile(file) : fromRasterFile(file)
}

/**
 * Réutilise un asset déjà en bibliothèque (même fichier) au lieu de dupliquer.
 */
export async function ensureVisualAsset(
  file: File,
  assets: Record<string, VisualAsset>,
): Promise<{ asset: VisualAsset; created: boolean }> {
  const key = fileSourceKey(file)
  const existing = findAssetBySourceKey(assets, key)
  if (existing) return { asset: existing, created: false }
  const asset = await loadVisualAsset(file)
  return { asset, created: true }
}
