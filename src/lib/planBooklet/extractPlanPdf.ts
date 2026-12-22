import { loadPdfjs } from '@/lib/planBooklet/loadPdfjs'
import type { PlanPdfDocument, PlanTextItem } from '@/lib/planBooklet/types'

function toUint8(data: ArrayBuffer | Uint8Array): Uint8Array {
  // pdfjs refuse un Buffer Node (sous-classe) : copie vers un Uint8Array nu.
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data.slice(0))
  }
  const copy = new Uint8Array(data.byteLength)
  copy.set(data)
  return copy
}

/**
 * Extrait le texte positionné de chaque page. Aucune cote n’est déduite du dessin.
 */
export async function extractPlanPdf(
  data: ArrayBuffer | Uint8Array,
  fileName: string,
): Promise<PlanPdfDocument> {
  const pdfjs = await loadPdfjs()
  const copy = toUint8(data)
  const pdf = await pdfjs.getDocument({
    data: copy,
    useSystemFonts: true,
  }).promise

  const pages = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 1 })
    const content = await page.getTextContent()
    const items: PlanTextItem[] = []
    for (const raw of content.items) {
      if (!('str' in raw)) continue
      const str = raw.str.replace(/\s+/g, ' ').trim()
      if (!str) continue
      const transform = raw.transform
      items.push({
        str,
        x: transform[4] ?? 0,
        y: transform[5] ?? 0,
        width: raw.width ?? 0,
        height: raw.height ?? 0,
      })
    }
    pages.push({
      pageNumber,
      width: viewport.width,
      height: viewport.height,
      items,
    })
  }

  return {
    fileName,
    pageCount: pdf.numPages,
    pages,
  }
}
