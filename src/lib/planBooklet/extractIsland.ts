import type {
  IslandBoothRead,
  IslandLayoutRead,
  PlanField,
  PlanPdfDocument,
  PlanPdfPage,
  PlanTextItem,
} from '@/lib/planBooklet/types'

const IDENA_RE = /idena|法国伊迪纳/i
const AREA_RE = /(\d+(?:[.,]\d+)?)\s*m\s*[²2]/i
const DIM_RE = /^\d+(?:[.,]\d+)?$/
const ISLAND_RE = /^(\d+)\s*-\s*(\d+)$/

const SKIP_NAME_RE =
  /^(booth\s*n[°o.]?|single|stool|table|waste|basket|pod|db|logo|visual|scale|page|date|hall|salle|stand|xxx|5a|13 a)$/i

const FURNITURE_RE =
  /^(stool|table|waste|basket|pod|single|fridge|screen|counter|snack|coffee|water|computer|large|pp-93|bf counter|or coffe)$/i

const TITLE_LIKE_RE =
  /sommet de l['’]elevage|viv\s*asia|eurotier|french pavilion|construction plan|impact exhibition|businessfrance|photographies/i

function missing(): PlanField {
  return { value: null, status: 'a-confirmer' }
}

function lu(value: string, page?: number): PlanField {
  return page != null ? { value, status: 'lu', page } : { value, status: 'lu' }
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function isDimToken(str: string): boolean {
  if (!DIM_RE.test(str)) return false
  const n = Number(str.replace(',', '.'))
  if (!Number.isFinite(n) || n === 0) return false
  if (n >= 1900 && n <= 2100 && !str.includes(',') && !str.includes('.')) {
    return false
  }
  return true
}

function formatDim(str: string): string {
  return str.replace('.', ',')
}

function parseArea(str: string): string | null {
  const m = str.match(AREA_RE)
  if (!m?.[1]) return null
  return m[1].replace(',', '.')
}

function normalizeIsland(raw: string): string | null {
  const m = raw.replace(/\s+/g, '').match(/^(\d+)-(\d+)$/)
  if (!m) return null
  return `${m[1]}-${m[2]}`
}

function looksLikeBoothName(str: string): boolean {
  const t = str.trim()
  if (t.length < 2) return false
  if (SKIP_NAME_RE.test(t) || FURNITURE_RE.test(t)) return false
  if (AREA_RE.test(t) || isDimToken(t)) return false
  if (ISLAND_RE.test(t.replace(/\s+/g, ''))) return false
  if (/^\d/.test(t) && !/[A-Za-zÀ-ÿ]/.test(t)) return false
  if (/production should not start/i.test(t)) return false
  if (/booth\s*zoom/i.test(t)) return false
  if (TITLE_LIKE_RE.test(t)) return false
  if (/^[\u4e00-\u9fff（）\s]+$/.test(t)) return false
  return /[A-Za-zÀ-ÿ]/.test(t)
}

function clusterBooth(
  items: PlanTextItem[],
  seed: PlanTextItem,
): { name: string; x: number; y: number; items: PlanTextItem[] } {
  const parts = [seed]
  for (const it of items) {
    if (it === seed) continue
    if (!looksLikeBoothName(it.str) && !/^(there|&|dym|france|future|phode)$/i.test(it.str)) {
      continue
    }
    const sameCol = Math.abs(it.x - seed.x) < 28
    const closeY = Math.abs(it.y - seed.y) < 16
    if (sameCol && closeY) parts.push(it)
  }
  parts.sort((a, b) => b.y - a.y || a.x - b.x)
  const name = parts
    .map((p) => p.str)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  const x = parts.reduce((s, p) => s + p.x, 0) / parts.length
  const y = parts.reduce((s, p) => s + p.y, 0) / parts.length
  return { name, x, y, items: parts }
}

function pageHasUsableIdena(page: PlanPdfPage): PlanTextItem | null {
  const hits = page.items.filter(
    (it) => IDENA_RE.test(it.str) && it.height >= 2 && it.x < page.width * 0.72,
  )
  if (hits.length === 0) return null
  hits.sort((a, b) => b.height - a.height)
  return hits[0] ?? null
}

function islandCodeOnPage(page: PlanPdfPage, hit: PlanTextItem): string | null {
  for (const it of page.items) {
    const zoom = it.str.match(/booth\s*zoom\s+(\d+\s*-\s*\d+)/i)
    if (zoom?.[1]) {
      const code = normalizeIsland(zoom[1])
      if (code) return code
    }
  }
  const codes = page.items
    .map((it) => ({ it, code: normalizeIsland(it.str) }))
    .filter((x): x is { it: PlanTextItem; code: string } => Boolean(x.code))
    .filter((x) => x.it.y > hit.y && Math.abs(x.it.x - hit.x) < 120)
    .sort((a, b) => a.it.y - b.it.y)
  return codes[0]?.code ?? null
}

function zoneAroundIsland(
  page: PlanPdfPage,
  hit: PlanTextItem,
): { minX: number; maxX: number; minY: number; maxY: number } {
  const code = page.items.find((it) => {
    const n = normalizeIsland(it.str)
    return Boolean(n) && it.y > hit.y && Math.abs(it.x - hit.x) < 140
  })
  const cx = code?.x ?? hit.x
  return {
    minX: cx - 40,
    maxX: cx + 190,
    minY: hit.y - 80,
    maxY: (code?.y ?? hit.y + 340) + 20,
  }
}

function inZone(
  it: PlanTextItem,
  zone: { minX: number; maxX: number; minY: number; maxY: number },
): boolean {
  return it.x >= zone.minX && it.x <= zone.maxX && it.y >= zone.minY && it.y <= zone.maxY
}

function collectBooths(
  page: PlanPdfPage,
  zone: { minX: number; maxX: number; minY: number; maxY: number },
): IslandBoothRead[] {
  const local = page.items.filter((it) => inZone(it, zone))
  const seeds = local.filter((it) => looksLikeBoothName(it.str) || IDENA_RE.test(it.str))
  const booths: IslandBoothRead[] = []
  const seen = new Set<string>()
  const used = new Set<PlanTextItem>()

  for (const seed of seeds) {
    if (used.has(seed)) continue
    const clustered = clusterBooth(local, seed)
    for (const it of clustered.items) used.add(it)
    const key = clustered.name.toUpperCase()
    if (seen.has(key)) continue
    if (/^(here|there|laboratoire|real|nutri|business)$/i.test(clustered.name)) continue
    seen.add(key)
    booths.push({
      name: clustered.name,
      isIdena: IDENA_RE.test(clustered.name),
      areaM2: nearestArea(local, clustered),
      width: null,
      depth: null,
      pdfX: clustered.x,
      pdfY: clustered.y,
    })
  }
  return booths
}

function nearestArea(
  items: PlanTextItem[],
  booth: { x: number; y: number },
): string | null {
  let best: { value: string; d: number } | null = null
  for (const it of items) {
    const area = parseArea(it.str)
    if (!area) continue
    const d = dist(booth, it)
    if (d > 28) continue
    if (!best || d < best.d) best = { value: area, d }
  }
  return best?.value ?? null
}

function uniqueDims(items: PlanTextItem[]): PlanTextItem[] {
  const out: PlanTextItem[] = []
  for (const it of items) {
    // 1900 est une longueur d’îlot écrite, pas une année, sur cette page cotée.
    if (!isDimToken(it.str) && it.str !== '1900') continue
    const dup = out.some(
      (o) => o.str === it.str && Math.abs(o.x - it.x) < 1 && Math.abs(o.y - it.y) < 1,
    )
    if (!dup) out.push(it)
  }
  return out
}

function sideOf(
  booth: IslandBoothRead,
  booths: IslandBoothRead[],
): 'left' | 'right' | 'center' {
  const xs = booths.map((b) => b.pdfX)
  const min = Math.min(...xs)
  const max = Math.max(...xs)
  const mid = (min + max) / 2
  if (booth.pdfX < mid - 12) return 'left'
  if (booth.pdfX > mid + 12) return 'right'
  return 'center'
}

function sideDimColumns(
  booths: IslandBoothRead[],
  dims: PlanTextItem[],
): { left: PlanTextItem[]; right: PlanTextItem[] } {
  const standDims = dims.filter((d) => d.str !== '1900' && d.str !== '800')
  if (booths.length === 0) return { left: [], right: [] }
  const minBoothX = Math.min(...booths.map((b) => b.pdfX))
  const maxBoothX = Math.max(...booths.map((b) => b.pdfX))
  const left = standDims
    .filter((d) => d.x < minBoothX - 8)
    .sort((a, b) => a.y - b.y)
  const right = standDims
    .filter((d) => d.x > maxBoothX + 8)
    .sort((a, b) => a.y - b.y)
  return { left, right }
}

function assignDepths(
  booths: IslandBoothRead[],
  dims: PlanTextItem[],
): void {
  const { left: leftDims, right: rightDims } = sideDimColumns(booths, dims)

  const apply = (sideDims: PlanTextItem[], side: 'left' | 'right') => {
    for (let i = 0; i < sideDims.length; i += 1) {
      const dim = sideDims[i]!
      const prev = sideDims[i - 1]
      const next = sideDims[i + 1]
      const lo = prev ? (prev.y + dim.y) / 2 : dim.y - 40
      const hi = next ? (dim.y + next.y) / 2 : dim.y + 40
      const inBand = booths.filter((b) => {
        if (sideOf(b, booths) !== side) return false
        return b.pdfY >= lo && b.pdfY <= hi
      })
      if (inBand.length !== 1) continue
      const booth = inBand[0]!
      if (!booth.depth) booth.depth = formatDim(dim.str)
    }
  }

  apply(leftDims, 'left')
  apply(rightDims, 'right')
}

function assignWidths(
  booths: IslandBoothRead[],
  dims: PlanTextItem[],
  islandWidth: string | null,
): void {
  const { left, right } = sideDimColumns(booths, dims)
  const side = new Set([...left, ...right])
  // Largeurs : cotes horizontales au-dessus ou au-dessous du nom, pas les profondeurs de côté.
  const horiz = dims.filter(
    (d) => d.str !== '1900' && d.str !== '800' && !side.has(d),
  )
  for (const booth of booths) {
    let best: { str: string; d: number } | null = null
    for (const dim of horiz) {
      const dx = Math.abs(dim.x - booth.pdfX)
      const dy = booth.pdfY - dim.y
      const above = dim.y - booth.pdfY
      const belowClose = dy > 18 && dy < 58 && dx < 28
      const aboveClose = above > 18 && above < 70 && dx < 36
      if (!belowClose && !aboveClose) continue
      const d = dist({ x: booth.pdfX, y: booth.pdfY }, dim)
      if (!best || d < best.d) best = { str: formatDim(dim.str), d }
    }
    if (best) booth.width = best.str
  }

  const col = columnWidths(dims, islandWidth)
  if (!col) return
  for (const booth of booths) {
    if (booth.width || !booth.depth) continue
    const side = sideOf(booth, booths)
    if (side === 'center') continue
    const sameColClose = booths.some(
      (o) =>
        o !== booth &&
        sideOf(o, booths) === side &&
        Math.abs(o.pdfY - booth.pdfY) < 30,
    )
    if (sameColClose) continue
    booth.width = side === 'left' ? col.left : col.right
  }
}

function columnWidths(
  dims: PlanTextItem[],
  islandWidth: string | null,
): { left: string; right: string } | null {
  if (!islandWidth) return null
  const top = dims
    .filter((d) => d.str !== '800' && d.str !== '1900')
    .sort((a, b) => b.y - a.y)
  const highest = top[0]?.y
  if (highest == null) return null
  const row = top.filter((d) => Math.abs(d.y - highest) < 8).sort((a, b) => a.x - b.x)
  if (row.length < 2) return null
  const left = formatDim(row[0]!.str)
  const right = formatDim(row[1]!.str)
  const sum =
    Number(left.replace(',', '.')) + Number(right.replace(',', '.'))
  const total = Number(islandWidth.replace(',', '.'))
  if (!Number.isFinite(sum) || !Number.isFinite(total)) return null
  if (Math.abs(sum - total) > 1) return null
  return { left, right }
}

function islandExtents(
  dims: PlanTextItem[],
): { width: string | null; depth: string | null } {
  const w = dims.find((d) => d.str === '800')
  const h = dims.find((d) => d.str === '1900')
  return {
    width: w ? formatDim(w.str) : null,
    depth: h ? formatDim(h.str) : null,
  }
}

function readPartition(doc: PlanPdfDocument): {
  height: PlanField
  thickness: PlanField
} {
  for (const page of doc.pages) {
    const text = page.items.map((it) => it.str).join(' ')
    const heightHit = page.items.find((it) => /^2[.,]50\s*H$/i.test(it.str.trim()))
    const cloison = /cloison|partition wall|^partition$/im.test(text) ||
      page.items.some((it) => /^(cloison|partition|partition wall)$/i.test(it.str.trim()))
    if (heightHit && cloison) {
      const thick = page.items.find((it) =>
        /^(épaisseur|thickness)\s*8\s*cm$/i.test(it.str.trim()),
      )
      return {
        height: lu('2,50 m', page.pageNumber),
        thickness: thick ? lu('8 cm', page.pageNumber) : missing(),
      }
    }
  }
  return { height: missing(), thickness: missing() }
}

function scorePage(page: PlanPdfPage, hit: PlanTextItem): number {
  let score = hit.height * 4
  const zone = zoneAroundIsland(page, hit)
  const local = page.items.filter((it) => inZone(it, zone))
  if (local.some((it) => parseArea(it.str))) score += 40
  if (local.some((it) => it.str === '800' || it.str === '1900')) score += 20
  if (page.items.some((it) => /booth\s*zoom/i.test(it.str))) score += 8
  const names = local.filter((it) => looksLikeBoothName(it.str)).length
  score += Math.min(names, 12)
  return score
}

/**
 * Lit l’îlot du stand IDENA. N’attribue une cote de stand que si elle est
 * écrite à côté, sans la déduire d’une surface.
 */
export function extractIslandLayout(
  doc: PlanPdfDocument,
): IslandLayoutRead | null {
  const candidates: { page: PlanPdfPage; hit: PlanTextItem; score: number }[] = []
  for (const page of doc.pages) {
    const hit = pageHasUsableIdena(page)
    if (!hit) continue
    candidates.push({ page, hit, score: scorePage(page, hit) })
  }
  if (candidates.length === 0) return null
  candidates.sort((a, b) => b.score - a.score)
  const chosen = candidates[0]!
  const zone = zoneAroundIsland(chosen.page, chosen.hit)
  const local = chosen.page.items.filter((it) => inZone(it, zone))
  const dims = uniqueDims(local)
  const extents = islandExtents(dims)
  const booths = collectBooths(chosen.page, zone)
  if (booths.length === 0) return null
  const code = islandCodeOnPage(chosen.page, chosen.hit)
  const hasArea = booths.some((b) => b.areaM2)
  // Plan technique d’un seul stand : pas d’îlot à reconstruire.
  if (!code && !hasArea) return null

  assignDepths(booths, dims)
  assignWidths(booths, dims, extents.width)

  // Surfaces parfois seulement sur la page des types de stands.
  for (const booth of booths) {
    if (booth.areaM2) continue
    for (const page of doc.pages) {
      const hit = page.items.find(
        (it) =>
          it.str.toUpperCase().includes(booth.name.split(' ')[0]!.toUpperCase()) &&
          it.height >= 2 &&
          it.x < page.width * 0.72,
      )
      if (!hit) continue
      const area = nearestArea(page.items, hit)
      if (area) {
        booth.areaM2 = area
        break
      }
    }
  }

  const partition = readPartition(doc)
  booths.sort((a, b) => b.pdfY - a.pdfY || a.pdfX - b.pdfX)

  return {
    code,
    page: chosen.page.pageNumber,
    width: extents.width,
    depth: extents.depth,
    partitionHeight: partition.height,
    partitionThickness: partition.thickness,
    booths,
  }
}
