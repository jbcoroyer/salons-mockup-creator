import * as pdfjs from 'pdfjs-dist'
import type { ImportProgressPayload } from '@/lib/importProgress'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

/** Côté long max pour la texture d’affichage HD. */
export const MAX_DISPLAY_PX = 4096
/**
 * Plafond canvas/GPU — au-delà, drawImage → texture noire.
 * On n’alloue jamais de bitmap/canvas plus grand.
 */
const SAFE_CANVAS_MAX_PX = 4096
/** Cap raster PDF « original » (évite OOM). */
const MAX_PDF_ORIGINAL_PX = 4096
const DISPLAY_JPEG_QUALITY = 0.92
/** Cibles createImageBitmap(+resize) décroissantes si OOM / noir. */
const RESIZE_ATTEMPTS = [4096, 3072, 2048, 1536, 1024, 768, 512] as const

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
  /** Preview jugée noire / corrompue → proposer réoptimisation. */
  needsReoptimize?: boolean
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

function targetSize(
  srcW: number,
  srcH: number,
  maxSide: number,
): { width: number; height: number } {
  const long = Math.max(srcW, srcH, 1)
  if (long <= maxSide) return { width: srcW, height: srcH }
  const scale = maxSide / long
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  }
}

function drawToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  if (width > SAFE_CANVAS_MAX_PX || height > SAFE_CANVAS_MAX_PX) {
    throw new Error(
      `Canvas refusé ${width}×${height} (max ${SAFE_CANVAS_MAX_PX})`,
    )
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D indisponible')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)
  return canvas
}

async function canvasToDisplay(
  canvas: HTMLCanvasElement,
): Promise<{ url: string; width: number; height: number; blob: Blob }> {
  if (isCanvasMostlyBlack(canvas)) {
    throw new Error('Preview noire (limite GPU) — retry plus petit')
  }
  const blob = await canvasToBlob(canvas)
  return {
    url: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
    blob,
  }
}

/** Échantillonne coins + centre : texture GPU noire = échec silencieux. */
export function isCanvasMostlyBlack(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return true
  const w = canvas.width
  const h = canvas.height
  if (w < 2 || h < 2) return true
  const points: Array<[number, number]> = [
    [1, 1],
    [w - 2, 1],
    [1, h - 2],
    [w - 2, h - 2],
    [Math.floor(w / 2), Math.floor(h / 2)],
    [Math.floor(w / 4), Math.floor(h / 4)],
    [Math.floor((3 * w) / 4), Math.floor((3 * h) / 4)],
  ]
  let dark = 0
  for (const [x, y] of points) {
    const [r, g, b] = ctx.getImageData(x, y, 1, 1).data
    if ((r ?? 0) < 14 && (g ?? 0) < 14 && (b ?? 0) < 14) dark += 1
  }
  return dark >= Math.ceil(points.length * 0.7)
}

/** Détecte une preview blob déjà noire (IndexedDB / vignette). */
export async function isDisplayUrlBlack(url: string): Promise<boolean> {
  try {
    const img = await loadImageFromUrl(url)
    if (img.naturalWidth < 2 || img.naturalHeight < 2) return true
    const w = Math.min(64, img.naturalWidth)
    const h = Math.min(64, img.naturalHeight)
    const canvas = drawToCanvas(img, w, h)
    return isCanvasMostlyBlack(canvas)
  } catch {
    return true
  }
}

function bitmapToCanvas(bitmap: ImageBitmap): HTMLCanvasElement {
  return drawToCanvas(bitmap, bitmap.width, bitmap.height)
}

/**
 * createImageBitmap(+resize) uniquement — JAMAIS sans resize si source > 4096.
 * Retente des cibles plus petites si OOM ou bitmap noire.
 */
async function tryCreateImageBitmapResized(
  blob: Blob,
  srcW: number,
  srcH: number,
  maxSide: number,
): Promise<HTMLCanvasElement | null> {
  if (typeof createImageBitmap !== 'function') return null

  const attempts = RESIZE_ATTEMPTS.filter((t) => t <= maxSide)
  const chain = attempts.length > 0 ? attempts : [maxSide]

  for (const cap of chain) {
    const { width, height } = targetSize(srcW, srcH, cap)
    try {
      const bmp = await createImageBitmap(blob, {
        resizeWidth: width,
        resizeHeight: height,
        resizeQuality: cap >= 2048 ? 'high' : 'medium',
      })
      try {
        if (bmp.width < 1 || bmp.height < 1) continue
        const canvas = bitmapToCanvas(bmp)
        if (isCanvasMostlyBlack(canvas)) {
          console.warn(
            '[assets] bitmap resize noire',
            width,
            '×',
            height,
            '→ retry plus petit',
          )
          continue
        }
        return canvas
      } finally {
        bmp.close()
      }
    } catch (err) {
      console.warn(
        '[assets] createImageBitmap resize échoué @',
        width,
        '×',
        height,
        err,
      )
    }
  }
  return null
}

/**
 * Downsample par tuiles : chaque tuile source est redimensionnée via
 * createImageBitmap(blob, sx,sy,sw,sh,{resize…}) — jamais de bitmap pleine rés.
 */
async function tileDownsampleToCanvas(
  blob: Blob,
  srcW: number,
  srcH: number,
  maxSide: number,
): Promise<HTMLCanvasElement> {
  const { width: outW, height: outH } = targetSize(srcW, srcH, maxSide)
  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D indisponible')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  // Fond non-noir pour détecter les tuiles manquantes
  ctx.fillStyle = '#e8e4dc'
  ctx.fillRect(0, 0, outW, outH)

  const scale = outW / srcW
  // Tuile source plafonnée pour que la sortie tuile reste ≤ 1024
  let srcTile = Math.min(2048, srcW, srcH)
  const maxOutTile = 1024
  if (srcTile * scale > maxOutTile) {
    srcTile = Math.max(256, Math.floor(maxOutTile / scale))
  }

  let painted = 0
  let failures = 0

  for (let sy = 0; sy < srcH; sy += srcTile) {
    for (let sx = 0; sx < srcW; sx += srcTile) {
      const sw = Math.min(srcTile, srcW - sx)
      const sh = Math.min(srcTile, srcH - sy)
      const dw = Math.max(1, Math.round(sw * scale))
      const dh = Math.max(1, Math.round(sh * scale))
      const dx = Math.round(sx * scale)
      const dy = Math.round(sy * scale)

      let ok = false
      // Passe 1 : resize natif sur la fenêtre source
      try {
        const bmp = await createImageBitmap(blob, sx, sy, sw, sh, {
          resizeWidth: dw,
          resizeHeight: dh,
          resizeQuality: 'medium',
        })
        try {
          ctx.drawImage(bmp, dx, dy)
          ok = true
          painted += 1
        } finally {
          bmp.close()
        }
      } catch {
        /* try smaller / no-resize on tiny tile */
      }

      if (!ok && sw <= SAFE_CANVAS_MAX_PX && sh <= SAFE_CANVAS_MAX_PX) {
        try {
          const bmp = await createImageBitmap(blob, sx, sy, sw, sh)
          try {
            if (
              bmp.width <= SAFE_CANVAS_MAX_PX &&
              bmp.height <= SAFE_CANVAS_MAX_PX
            ) {
              ctx.drawImage(bmp, dx, dy, dw, dh)
              ok = true
              painted += 1
            }
          } finally {
            bmp.close()
          }
        } catch {
          failures += 1
        }
      } else if (!ok) {
        failures += 1
      }

      // Yield UI
      if ((painted + failures) % 4 === 0) {
        await new Promise((r) => setTimeout(r, 0))
      }
    }
  }

  if (painted === 0) {
    throw new Error('Tuiles : aucune région décodable')
  }
  if (isCanvasMostlyBlack(canvas)) {
    throw new Error('Tuiles : résultat noir')
  }
  return canvas
}

/**
 * Petit fichier seulement (≤4096) : decode Image + canvas OK.
 * Interdit pour les mégapixels (decode pleine rés → noir / OOM).
 */
async function resizeSmallViaImage(
  blob: Blob,
  srcW: number,
  srcH: number,
): Promise<{ url: string; width: number; height: number; blob: Blob }> {
  if (Math.max(srcW, srcH) > SAFE_CANVAS_MAX_PX) {
    throw new Error('Image trop grande pour le chemin <img>')
  }
  const objectUrl = URL.createObjectURL(blob)
  try {
    const img = await loadImageFromUrl(objectUrl)
    const { width, height } = targetSize(
      img.naturalWidth || srcW,
      img.naturalHeight || srcH,
      MAX_DISPLAY_PX,
    )
    return canvasToDisplay(drawToCanvas(img, width, height))
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Pipeline unique : jamais de bitmap pleine résolution.
 * 1) createImageBitmap(+resize) cibles décroissantes + rejet si noir
 * 2) downsample par tuiles (toujours resize / tuile ≤ safe)
 * 3) <img> seulement si source déjà ≤ 4096
 */
async function resizeBlobForDisplay(
  blob: Blob,
  srcW: number,
  srcH: number,
  onProgress?: LoadVisualOptions['onProgress'],
): Promise<{ url: string; width: number; height: number; blob: Blob }> {
  const long = Math.max(srcW, srcH, 1)

  // 1) Resize natif (chemin sûr)
  report(onProgress, {
    phase: 'resize',
    filePercent: 45,
    detail:
      long > MAX_DISPLAY_PX
        ? `Réduction native ${srcW}×${srcH} → ≤${MAX_DISPLAY_PX}…`
        : 'Optimisation HD…',
  })
  const native = await tryCreateImageBitmapResized(
    blob,
    srcW,
    srcH,
    MAX_DISPLAY_PX,
  )
  if (native) return canvasToDisplay(native)

  // 2) Tuiles si source > safe (jamais Image pleine rés)
  if (long > SAFE_CANVAS_MAX_PX) {
    report(onProgress, {
      phase: 'resize',
      filePercent: 60,
      detail: 'Downsample progressif par tuiles…',
    })
    await new Promise((r) => setTimeout(r, 0))
    const tiled = await tileDownsampleToCanvas(
      blob,
      srcW,
      srcH,
      MAX_DISPLAY_PX,
    )
    return canvasToDisplay(tiled)
  }

  // 3) Petit fichier : Image OK
  return resizeSmallViaImage(blob, srcW, srcH)
}

/** Resize d’une source déjà en mémoire (canvas PDF ≤ 4096). */
async function resizeForDisplay(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
): Promise<{ url: string; width: number; height: number; blob: Blob }> {
  const { width, height } = targetSize(srcW, srcH, MAX_DISPLAY_PX)
  if (
    srcW <= SAFE_CANVAS_MAX_PX &&
    srcH <= SAFE_CANVAS_MAX_PX &&
    Math.max(srcW, srcH) <= MAX_DISPLAY_PX
  ) {
    return canvasToDisplay(drawToCanvas(source, width, height))
  }

  // Progressive halves without exceeding SAFE
  let w = srcW
  let h = srcH
  let current: CanvasImageSource = source
  let ownsBitmap = false

  while (Math.max(w, h) > MAX_DISPLAY_PX) {
    const half = Math.ceil(Math.max(w, h) / 2)
    const cap = Math.min(SAFE_CANVAS_MAX_PX, Math.max(MAX_DISPLAY_PX, half))
    const next = targetSize(w, h, cap)
    if (next.width >= w && next.height >= h) break
    const canvas = drawToCanvas(current, next.width, next.height)
    if (ownsBitmap && current instanceof ImageBitmap) current.close()
    current = canvas
    ownsBitmap = false
    w = next.width
    h = next.height
  }

  if (!(current instanceof HTMLCanvasElement)) {
    current = drawToCanvas(current, w, h)
  }
  return canvasToDisplay(current)
}

/** Lit largeur/hauteur JPEG/PNG sans décoder toute la bitmap GPU. */
async function probeRasterSize(
  file: File,
): Promise<{ width: number; height: number }> {
  // Lire assez pour SOF JPEG (APP segments longs)
  const buf = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer())

  // PNG : IHDR à l’offset 16
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const width =
      (buf[16]! << 24) | (buf[17]! << 16) | (buf[18]! << 8) | buf[19]!
    const height =
      (buf[20]! << 24) | (buf[21]! << 16) | (buf[22]! << 8) | buf[23]!
    if (width > 0 && height > 0) return { width, height }
  }

  // JPEG : chercher SOF0/2
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i < buf.length - 8) {
      if (buf[i] !== 0xff) {
        i += 1
        continue
      }
      const marker = buf[i + 1]!
      if (marker === 0xd9 || marker === 0xda) break
      const soft =
        marker === 0xc0 ||
        marker === 0xc1 ||
        marker === 0xc2 ||
        marker === 0xc3
      const len = (buf[i + 2]! << 8) | buf[i + 3]!
      if (soft && i + 8 < buf.length) {
        const height = (buf[i + 5]! << 8) | buf[i + 6]!
        const width = (buf[i + 7]! << 8) | buf[i + 8]!
        if (width > 0 && height > 0) return { width, height }
      }
      if (len < 2) break
      i += 2 + len
    }
  }

  // WebP VP8X
  if (
    buf.length > 30 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[12] === 0x56 &&
    buf[13] === 0x50 &&
    buf[14] === 0x38 &&
    buf[15] === 0x58
  ) {
    const width = 1 + buf[24]! + (buf[25]! << 8) + (buf[26]! << 16)
    const height = 1 + buf[27]! + (buf[28]! << 8) + (buf[29]! << 16)
    if (width > 0 && height > 0) return { width, height }
  }

  throw new Error(
    'Impossible de lire les dimensions sans décoder (fichier non JPEG/PNG/WebP ?)',
  )
}

async function fromRasterFile(
  file: File,
  onProgress?: LoadVisualOptions['onProgress'],
): Promise<VisualAsset> {
  report(onProgress, {
    phase: 'reading',
    filePercent: 12,
    detail: 'Lecture en-têtes image…',
  })
  await new Promise((r) => setTimeout(r, 0))

  const { width: originalWidth, height: originalHeight } =
    await probeRasterSize(file)

  report(onProgress, {
    phase: 'resize',
    filePercent: 35,
    detail:
      Math.max(originalWidth, originalHeight) > MAX_DISPLAY_PX
        ? `Réduction ${originalWidth}×${originalHeight} → ≤${MAX_DISPLAY_PX} px…`
        : 'Optimisation HD…',
  })
  await new Promise((r) => setTimeout(r, 0))

  const display = await resizeBlobForDisplay(
    file,
    originalWidth,
    originalHeight,
    onProgress,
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
    originalWidth,
    originalHeight,
    displayUrl: display.url,
    displayWidth: display.width,
    displayHeight: display.height,
    createdAt: Date.now(),
    needsReoptimize: false,
  }
}

/**
 * Scale PDF pour que la page entière tienne dans maxPx (côté long),
 * sans crop carré ni plafond indépendant W/H.
 */
export function pdfPageFitScale(
  baseWidth: number,
  baseHeight: number,
  maxPx = MAX_PDF_ORIGINAL_PX,
): number {
  const w = Math.max(1, baseWidth)
  const h = Math.max(1, baseHeight)
  // Toute la page dans le carré max×max, ratio conservé — jamais forcer ≥ 1
  return Math.min(maxPx / w, maxPx / h)
}

/**
 * PDF : rasterise la 1ʳᵉ page entière ≤ 4096 (aspect conservé, pas de crop).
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
  const scale = pdfPageFitScale(base.width, base.height, MAX_PDF_ORIGINAL_PX)
  const viewport = page.getViewport({ scale })

  const canvasW = Math.max(1, Math.floor(viewport.width))
  const canvasH = Math.max(1, Math.floor(viewport.height))
  if (canvasW > SAFE_CANVAS_MAX_PX || canvasH > SAFE_CANVAS_MAX_PX) {
    throw new Error('Raster PDF hors plafond GPU — scale invalide')
  }

  report(onProgress, {
    phase: 'pdf',
    filePercent: 45,
    detail: `Rasterisation pleine page ${canvasW}×${canvasH}…`,
  })
  await new Promise((r) => setTimeout(r, 0))

  // Canvas = viewport exact → page entière, pas de crop 4096²
  const originalCanvas = document.createElement('canvas')
  originalCanvas.width = canvasW
  originalCanvas.height = canvasH
  const octx = originalCanvas.getContext('2d')
  if (!octx) throw new Error('Canvas 2D indisponible')
  octx.imageSmoothingEnabled = true
  octx.imageSmoothingQuality = 'high'
  octx.fillStyle = '#ffffff'
  octx.fillRect(0, 0, canvasW, canvasH)
  await page.render({
    canvasContext: octx,
    viewport,
  }).promise

  const originalWidth = originalCanvas.width
  const originalHeight = originalCanvas.height

  report(onProgress, {
    phase: 'resize',
    filePercent: 75,
    detail: 'Optimisation HD…',
  })
  await new Promise((r) => setTimeout(r, 0))

  // Déjà ≤ 4096 : resizeForDisplay ne doit pas déformer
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
    needsReoptimize: false,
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
 * Ré-optimise un asset existant à partir d’un nouveau fichier (ou du même).
 * Conserve l’id pour ne pas casser les zones liées.
 */
export async function reoptimizeVisualAsset(
  existing: VisualAsset,
  file: File,
  options?: LoadVisualOptions,
): Promise<VisualAsset> {
  const fresh = await loadVisualAsset(file, options)
  if (existing.displayUrl.startsWith('blob:')) {
    URL.revokeObjectURL(existing.displayUrl)
  }
  return {
    ...fresh,
    id: existing.id,
    sourceKey: existing.sourceKey || fresh.sourceKey,
    createdAt: existing.createdAt,
    needsReoptimize: false,
  }
}

/**
 * Réutilise un asset déjà en bibliothèque (même fichier) au lieu de dupliquer.
 * Si l’existant est marqué noir / needsReoptimize → recharge.
 */
export async function ensureVisualAsset(
  file: File,
  assets: Record<string, VisualAsset>,
  options?: LoadVisualOptions,
): Promise<{ asset: VisualAsset; created: boolean }> {
  const key = fileSourceKey(file)
  const existing = findAssetBySourceKey(assets, key)
  if (existing && !existing.needsReoptimize) {
    report(options?.onProgress, {
      phase: 'dedupe',
      filePercent: 100,
      detail: 'Déjà en bibliothèque',
    })
    return { asset: existing, created: false }
  }
  if (existing?.needsReoptimize) {
    const asset = await reoptimizeVisualAsset(existing, file, options)
    return { asset, created: true }
  }
  const asset = await loadVisualAsset(file, options)
  return { asset, created: true }
}
