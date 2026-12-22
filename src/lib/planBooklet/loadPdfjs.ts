type PdfjsModule = typeof import('pdfjs-dist')

let cached: Promise<PdfjsModule> | null = null

/**
 * pdfjs : build navigateur + worker en UI ; build legacy en Node (tests).
 */
export function loadPdfjs(): Promise<PdfjsModule> {
  if (!cached) {
    cached = (async () => {
      if (typeof window === 'undefined') {
        const pdfjs = (await import(
          'pdfjs-dist/legacy/build/pdf.mjs'
        )) as unknown as PdfjsModule
        return pdfjs
      }
      const pdfjs = await import('pdfjs-dist')
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url,
      ).toString()
      return pdfjs
    })()
  }
  return cached
}
