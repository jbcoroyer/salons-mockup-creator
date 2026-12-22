import type {
  FieldStatus,
  IdenaMatch,
  IdenaStandSheet,
  PlanAnalysis,
  PlanDocKind,
  PlanField,
  PlanNeighbor,
  PlanPdfDocument,
  PlanPdfPage,
  PlanTextItem,
} from '@/lib/planBooklet/types'
import { extractIslandLayout } from '@/lib/planBooklet/extractIsland'

const IDENA_RE = /idena|法国伊迪纳/i
const AREA_RE = /(\d+(?:[.,]\d+)?)\s*m\s*[²2]/i
const DIM_RE = /^\d+(?:[.,]\d+)?$/
const ISLAND_RE = /^(\d+)\s*-\s*(\d+)$/
const STAND_CODE_RE = /^[0-9]{1,2}[A-Z][0-9]{1,3}(?:-[0-9]+)?$/i
const BOOTH_LABEL_RE = /^booth\s*n[°o.]?$/i
const HALL_WORD_RE = /\b(?:halls?|halle)\s*([0-9]{1,2}(?:\s*&\s*[0-9]{1,2})?)/gi
const YEAR_RE = /\b(20[0-3][0-9])\b/

const SKIP_NAME_RE =
  /^(booth\s*n[°o.]?|single|stool|table|waste|basket|pod|db|logo|visual|scale|page|date|hall|salle|stand|idena|法国伊迪纳)$/i

const TITLE_LIKE_RE =
  /sommet de l['’]elevage|viv\s*asia|eurotier|french pavilion|construction plan|impact exhibition|businessfrance|photographies/i

function lu(value: string, page?: number): PlanField {
  return page != null ? { value, status: 'lu', page } : { value, status: 'lu' }
}

function missing(): PlanField {
  return { value: null, status: 'a-confirmer' }
}

function pageText(page: PlanPdfPage): string {
  return page.items.map((it) => it.str).join(' ')
}

function allText(doc: PlanPdfDocument): string {
  return doc.pages.map(pageText).join('\n')
}

function itemCount(doc: PlanPdfDocument): number {
  return doc.pages.reduce((n, p) => n + p.items.length, 0)
}

function dist(a: PlanTextItem, b: PlanTextItem): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.hypot(dx, dy)
}

function normalizeIsland(raw: string): string | null {
  const m = raw.replace(/\s+/g, '').match(/^(\d+)-(\d+)$/)
  if (!m) return null
  return `${m[1]}-${m[2]}`
}

function isIdenaItem(item: PlanTextItem): boolean {
  return IDENA_RE.test(item.str)
}

function parseArea(str: string): string | null {
  const m = str.match(AREA_RE)
  if (!m?.[1]) return null
  return m[1].replace(',', '.')
}

function isDimToken(str: string): boolean {
  if (!DIM_RE.test(str)) return false
  const n = Number(str.replace(',', '.'))
  if (!Number.isFinite(n)) return false
  // Évite années, pages, et zéro de barre d’échelle.
  if (n === 0) return false
  if (n >= 1900 && n <= 2100 && !str.includes(',') && !str.includes('.')) {
    return false
  }
  return true
}

function formatDim(str: string): string {
  return str.replace('.', ',')
}

function looksLikeName(str: string): boolean {
  const t = str.trim()
  if (t.length < 2) return false
  if (SKIP_NAME_RE.test(t)) return false
  if (AREA_RE.test(t)) return false
  if (isDimToken(t)) return false
  if (ISLAND_RE.test(t.replace(/\s+/g, ''))) return false
  if (STAND_CODE_RE.test(t)) return false
  if (/^\d/.test(t) && !/[A-Za-zÀ-ÿ]/.test(t)) return false
  if (/production should not start/i.test(t)) return false
  if (/business france/i.test(t) && t.length > 20) return false
  if (TITLE_LIKE_RE.test(t)) return false
  if (/m\s*[²2]/i.test(t)) return false
  return /[A-Za-zÀ-ÿ\u4e00-\u9fff]/.test(t)
}

function clusterName(
  page: PlanPdfPage,
  seed: PlanTextItem,
): { name: string; items: PlanTextItem[] } {
  const parts = [seed]
  for (const it of page.items) {
    if (it === seed) continue
    if (!looksLikeName(it.str) && !/^(there|&)$/i.test(it.str)) continue
    if (isIdenaItem(it)) continue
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
  return { name, items: parts }
}

function identifySalon(text: string): PlanField {
  if (/viv\s*asia/i.test(text)) return lu('VIV Asia')
  if (/sommet de l['’]elevage/i.test(text)) return lu('Sommet de l’Élevage')
  if (/eurotier/i.test(text)) return lu('EuroTier')
  if (/\bspace\b/i.test(text) && /toulouse/i.test(text)) return lu('SPACE')
  return missing()
}

function identifyYear(text: string, salon: PlanField): PlanField {
  if (salon.value === 'VIV Asia') {
    const m = text.match(/viv\s*asia[^\n]{0,40}?(20[0-3][0-9])/i)
    if (m?.[1]) return lu(m[1])
  }
  if (salon.value === 'Sommet de l’Élevage') {
    const m = text.match(/sommet de l['’]elevage\s+(20[0-3][0-9])/i)
    if (m?.[1]) return lu(m[1])
  }
  if (salon.value === 'EuroTier') {
    const m = text.match(/eurotier[^\n]{0,40}?(20[0-3][0-9])/i)
    if (m?.[1]) return lu(m[1])
  }
  // Année d’expo écrite près des dates, pas la date de dessin seule.
  const expo = text.match(
    /(?:exhibition date|10\s*[-to]+\s*12|novembre|november|march|mars)[^\n]{0,24}(20[0-3][0-9])/i,
  )
  if (expo?.[1]) return lu(expo[1])
  if (salon.status === 'lu') {
    const y = text.match(YEAR_RE)
    if (y?.[1]) return lu(y[1])
  }
  return missing()
}

function formatHallList(ids: string[]): PlanField {
  const list = [...new Set(ids)].sort((a, b) => Number(a) - Number(b))
  if (list.length === 0) return missing()
  return lu(list.join(' et '))
}

function identifyHalls(text: string): PlanField {
  // Cartouche pavillon : « (hall 1 & 5) » — pas les halls du parc sur la vue d’ensemble.
  const paren = text.match(/\(halls?\s*([0-9]{1,2}(?:\s*&\s*[0-9]{1,2})+)\)/i)
  if (paren?.[1]) {
    return formatHallList(
      paren[1].split('&').map((p) => String(Number(p.trim()))),
    )
  }
  const totals = [
    ...text.matchAll(/total area hall\s*([0-9]{1,2})/gi),
  ].map((m) => String(Number(m[1])))
  if (totals.length > 0) return formatHallList(totals)

  const found = new Set<string>()
  for (const m of text.matchAll(HALL_WORD_RE)) {
    const raw = m[1]?.replace(/\s+/g, '') ?? ''
    if (!raw) continue
    for (const part of raw.split('&')) {
      if (part) found.add(String(Number(part)))
    }
  }
  return formatHallList([...found])
}

function detectKind(doc: PlanPdfDocument, text: string): PlanDocKind {
  const n = itemCount(doc)
  if (n === 0) return 'scan'
  const hasArea = AREA_RE.test(text)
  const hasDims = doc.pages.some((p) => p.items.some((it) => isDimToken(it.str)))
  const hasScale = /scale\s*:?\s*1\s*[/:]\s*\d+|ech\.\s*1\s*[/:]\s*\d+|1m\b/i.test(
    text,
  )
  if (!hasArea && !hasDims) return 'schema-sans-cote'
  if (doc.pageCount >= 3 || /carnet|pavilion|pavillon|construction plan/i.test(text)) {
    return 'carnet-cote'
  }
  if (hasScale || hasDims) return 'plan-technique'
  return 'inconnu'
}

function kindLabel(kind: PlanDocKind): string {
  switch (kind) {
    case 'carnet-cote':
      return 'Carnet de plan coté'
    case 'plan-technique':
      return 'Plan technique de stand'
    case 'schema-sans-cote':
      return 'Schéma sans cote'
    case 'scan':
      return 'Scan (texte non extractible)'
    default:
      return 'Plan non reconnu'
  }
}

function findIdenaMatches(doc: PlanPdfDocument): IdenaMatch[] {
  const matches: IdenaMatch[] = []
  for (const page of doc.pages) {
    for (const it of page.items) {
      if (!isIdenaItem(it)) continue
      matches.push({
        page: page.pageNumber,
        label: it.str,
        x: it.x,
        y: it.y,
        height: it.height,
      })
    }
  }
  return matches
}

/** Ignore les micro-libellés de cartouche / mini-plan. */
function usableMatches(matches: IdenaMatch[]): IdenaMatch[] {
  const usable = matches.filter((m) => m.height >= 2)
  return usable.length > 0 ? usable : matches
}

function nearestArea(
  page: PlanPdfPage,
  hit: PlanTextItem,
): { value: string; page: number } | null {
  let best: { value: string; d: number } | null = null
  for (const it of page.items) {
    const area = parseArea(it.str)
    if (!area) continue
    const d = dist(hit, it)
    if (d > 90) continue
    if (!best || d < best.d) best = { value: area, d }
  }
  return best ? { value: best.value, page: page.pageNumber } : null
}

function localDimensions(
  page: PlanPdfPage,
  hit: PlanTextItem,
): string[] {
  const found: { str: string; d: number }[] = []
  for (const it of page.items) {
    if (!isDimToken(it.str)) continue
    const d = dist(hit, it)
    // Cotes de stand proches du nom, pas les totaux d’îlot trop loin.
    if (d > 70) continue
    found.push({ str: formatDim(it.str), d })
  }
  found.sort((a, b) => a.d - b.d)
  // Deux côtés peuvent porter la même cote (ex. 400 et 400) : on garde les jetons.
  return found.map((f) => f.str)
}

function pageDimensionsFallback(page: PlanPdfPage): string[] {
  const unique: string[] = []
  for (const it of page.items) {
    if (!isDimToken(it.str)) continue
    const v = formatDim(it.str)
    // Totaux d’îlot / barres : on ne les prend au fallback 1 page
    // que s’ils ressemblent à une cote de stand (présence de décimale ou petite valeur).
    if (!unique.includes(v)) unique.push(v)
  }
  return unique
}

function findStandNumberNear(
  page: PlanPdfPage,
  hit: PlanTextItem,
): string | null {
  let best: { str: string; d: number } | null = null
  for (const it of page.items) {
    const code =
      STAND_CODE_RE.test(it.str) || /^[A-Z]\d{1,3}$/i.test(it.str)
    if (!code) continue
    // Sous le nom, même colonne — évite d’attribuer le n° du voisin.
    const sameCol = Math.abs(it.x - hit.x) < 50
    const below = it.y <= hit.y + 6 && hit.y - it.y < 70
    if (sameCol && below) {
      const d = dist(hit, it)
      if (!best || d < best.d) best = { str: it.str, d }
    }
  }
  if (best) return best.str
  // Plan technique : B61 en face du nom, même ligne.
  for (const it of page.items) {
    if (!/^[A-Z]\d{1,3}$/i.test(it.str)) continue
    if (Math.abs(it.y - hit.y) < 8) return it.str
  }
  return null
}

function boothNumberEmpty(page: PlanPdfPage, hit: PlanTextItem): boolean {
  const labels = page.items.filter((it) => BOOTH_LABEL_RE.test(it.str))
  const near = labels.filter(
    (it) => Math.abs(it.x - hit.x) < 40 && it.y > hit.y && it.y - hit.y < 24,
  )
  if (near.length === 0) return false
  // Un numéro serait un token entre BOOTH N° et le nom, ou juste après le label.
  for (const label of near) {
    const numbered = page.items.some((it) => {
      if (it === label) return false
      if (!/\d/.test(it.str)) return false
      if (AREA_RE.test(it.str) || isDimToken(it.str)) return false
      return (
        Math.abs(it.x - label.x) < 50 &&
        it.y < label.y &&
        label.y - it.y < 20
      )
    })
    if (!numbered) return true
  }
  return false
}

function findIsland(doc: PlanPdfDocument, hitPage: PlanPdfPage, hit: PlanTextItem): PlanField {
  // Titre de zoom : BOOTH ZOOM 5-1332
  for (const page of doc.pages) {
    const hasUsableIdena = page.items.some(
      (it) => isIdenaItem(it) && it.height >= 2 && it.x < page.width * 0.7,
    )
    if (!hasUsableIdena) continue
    for (const it of page.items) {
      const zoom = it.str.match(/booth\s*zoom\s+(\d+\s*-\s*\d+)/i)
      if (zoom?.[1]) {
        const code = normalizeIsland(zoom[1])
        if (code) return lu(code, page.pageNumber)
      }
    }
  }

  // Code d’îlot au-dessus du stand, même page.
  const codes = hitPage.items
    .map((it) => ({ it, code: normalizeIsland(it.str) }))
    .filter((x): x is { it: PlanTextItem; code: string } => Boolean(x.code))
    .filter((x) => x.it.y > hit.y)
    .sort((a, b) => a.it.y - b.it.y)
  const closest = codes[0]
  if (closest) return lu(closest.code, hitPage.pageNumber)
  return missing()
}

function hallFromIslandOrNearby(
  docText: string,
  island: PlanField,
  page: PlanPdfPage,
  hit: PlanTextItem,
): PlanField {
  for (const it of page.items) {
    const m = it.str.match(/^(?:hall|halle)\s*([0-9]{1,2})$/i)
    if (m?.[1] && (Math.abs(it.y - hit.y) < 30 || page.items.length < 40)) {
      return lu(String(Number(m[1])), page.pageNumber)
    }
  }
  if (island.value) {
    const prefix = island.value.split('-')[0]
    if (prefix && new RegExp(`(?:hall|halle)\\s*0*${prefix}\\b`, 'i').test(docText)) {
      return lu(String(Number(prefix)), island.page)
    }
  }
  return missing()
}

function neighborRelation(
  hit: PlanTextItem,
  other: PlanTextItem,
): string | undefined {
  const dx = other.x - hit.x
  const dy = other.y - hit.y
  if (Math.abs(dy) <= 18 && dx > 24) return 'à droite'
  if (Math.abs(dy) <= 18 && dx < -24) return 'à gauche'
  if (Math.abs(dx) <= 36 && dy > 24) return 'au-dessus'
  if (Math.abs(dx) <= 36 && dy < -24) return 'en dessous'
  return undefined
}

function findNeighbors(
  page: PlanPdfPage,
  hit: PlanTextItem,
): PlanNeighbor[] {
  const neighbors: PlanNeighbor[] = []
  const seen = new Set<string>()
  const candidates = page.items.filter((it) => {
    if (it === hit || isIdenaItem(it)) return false
    if (!looksLikeName(it.str)) return false
    // Sous-titres chinois : garder le nom latin du même stand.
    if (/^[\u4e00-\u9fff（）\s]+$/.test(it.str)) return false
    const d = dist(hit, it)
    return d > 8 && d < 120
  })

  for (const seed of candidates) {
    const clustered = clusterName(page, seed)
    const key = clustered.name.toUpperCase()
    if (seen.has(key)) continue
    if (IDENA_RE.test(clustered.name)) continue
    // Ignore fragments trop génériques.
    if (/^(here|there|laboratoire|production|france|animal|care)$/i.test(clustered.name)) {
      continue
    }
    seen.add(key)
    const stand = findStandNumberNear(page, seed) ?? undefined
    neighbors.push({
      name: clustered.name,
      relation: neighborRelation(hit, seed),
      ...(stand ? { standNumber: stand } : {}),
    })
  }

  // Priorise les voisins avec une relation claire, max 6.
  neighbors.sort((a, b) => {
    const ar = a.relation ? 0 : 1
    const br = b.relation ? 0 : 1
    return ar - br
  })
  const related = neighbors.filter((n) => n.relation)
  return (related.length > 0 ? related : neighbors).slice(0, 6)
}

function pickPrimaryHit(
  doc: PlanPdfDocument,
  matches: IdenaMatch[],
): { page: PlanPdfPage; item: PlanTextItem; match: IdenaMatch } | null {
  const usable = usableMatches(matches)
  if (usable.length === 0) return null

  const scored = usable.map((m) => {
    const page = doc.pages.find((p) => p.pageNumber === m.page)
    let score = m.height * 10
    if (page) {
      const item = page.items.find(
        (it) => isIdenaItem(it) && Math.abs(it.x - m.x) < 0.2 && Math.abs(it.y - m.y) < 0.2,
      )
      if (item && nearestArea(page, item)) score += 40
      if (page.items.some((it) => /booth\s*zoom/i.test(it.str))) score += 15
      // Mini-plan de cartouche : souvent à droite de page.
      if (m.x > (page.width ?? 800) * 0.75) score -= 30
    }
    return { m, score }
  })
  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]
  if (!best) return null
  const page = doc.pages.find((p) => p.pageNumber === best.m.page)
  if (!page) return null
  const item = page.items.find(
    (it) =>
      isIdenaItem(it) &&
      Math.abs(it.x - best.m.x) < 0.2 &&
      Math.abs(it.y - best.m.y) < 0.2,
  )
  if (!item) return null
  return { page, item, match: best.m }
}

function collectArea(
  doc: PlanPdfDocument,
  primary: PlanTextItem,
  primaryPage: PlanPdfPage,
): PlanField {
  const local = nearestArea(primaryPage, primary)
  if (local) return lu(`${local.value} m²`, local.page)
  for (const page of doc.pages) {
    for (const it of page.items) {
      if (!isIdenaItem(it) || it.height < 2) continue
      const area = nearestArea(page, it)
      if (area) return lu(`${area.value} m²`, area.page)
    }
  }
  // Plan 1 page : surface écrite près du titre.
  if (doc.pageCount === 1) {
    for (const it of primaryPage.items) {
      const area = parseArea(it.str)
      if (area) return lu(`${area} m²`, primaryPage.pageNumber)
    }
  }
  return missing()
}

function collectDimensions(
  doc: PlanPdfDocument,
  primary: PlanTextItem,
  primaryPage: PlanPdfPage,
): PlanField {
  const tryPages: { page: PlanPdfPage; hit: PlanTextItem }[] = [
    { page: primaryPage, hit: primary },
  ]
  for (const page of doc.pages) {
    for (const it of page.items) {
      if (!isIdenaItem(it) || it.height < 2) continue
      tryPages.push({ page, hit: it })
    }
  }

  for (const { page, hit } of tryPages) {
    const dims = localDimensions(page, hit)
    if (dims.length >= 2) {
      return lu(`${dims[0]} × ${dims[1]}`, page.pageNumber)
    }
    if (dims.length === 1 && doc.pageCount === 1) {
      return lu(dims[0]!, page.pageNumber)
    }
  }

  if (doc.pageCount === 1) {
    const dims = pageDimensionsFallback(primaryPage).filter((d) => {
      const n = Number(d.replace(',', '.'))
      return n > 0 && n < 100
    })
    const uniq = [...new Set(dims)]
    if (uniq.length >= 2) {
      return lu(`${uniq[0]} × ${uniq[1]}`, primaryPage.pageNumber)
    }
  }
  return missing()
}

function collectUnit(doc: PlanPdfDocument, dimensions: PlanField): PlanField {
  if (dimensions.status !== 'lu' || !dimensions.value) return missing()
  const text = allText(doc)
  // Unité collée à une cote de stand.
  if (/\d\s*cm\b/i.test(dimensions.value) || /\d\s*m\b/i.test(dimensions.value)) {
    return lu(dimensions.value.toLowerCase().includes('cm') ? 'cm' : 'm')
  }
  // Cotes type 4,00 / 9,00 + barre 1m → mètres écrits sur le plan.
  if (/\d,\d{2}/.test(dimensions.value) && /\b1m\b/i.test(text)) {
    return lu('m')
  }
  return missing()
}

function collectNeighbors(
  doc: PlanPdfDocument,
  primaryPage: PlanPdfPage,
  primary: PlanTextItem,
): { neighbors: PlanNeighbor[]; status: FieldStatus } {
  const pages: { page: PlanPdfPage; hit: PlanTextItem; score: number }[] = []
  for (const page of doc.pages) {
    for (const it of page.items) {
      if (!isIdenaItem(it) || it.height < 2 || it.x >= page.width * 0.75) continue
      // Mini-légendes trop denses : on préfère la page où la surface est à côté du nom.
      let score = it.height
      if (nearestArea(page, it)) score += 50
      pages.push({ page, hit: it, score })
    }
  }
  if (pages.length === 0) {
    pages.push({ page: primaryPage, hit: primary, score: 0 })
  }
  pages.sort((a, b) => b.score - a.score)
  const chosen = pages[0]!
  const best = findNeighbors(chosen.page, chosen.hit)

  // Cases voisines sans nom, ou aucun nom assez proche.
  if (best.length === 0) {
    return { neighbors: [], status: 'a-confirmer' }
  }
  return { neighbors: best, status: 'lu' }
}

function collectStandNumber(
  doc: PlanPdfDocument,
  primaryPage: PlanPdfPage,
  primary: PlanTextItem,
): PlanField {
  const direct = findStandNumberNear(primaryPage, primary)
  if (direct) return lu(direct, primaryPage.pageNumber)
  for (const page of doc.pages) {
    for (const it of page.items) {
      if (!isIdenaItem(it) || it.height < 2) continue
      const n = findStandNumberNear(page, it)
      if (n) return lu(n, page.pageNumber)
    }
  }
  if (boothNumberEmpty(primaryPage, primary)) return missing()
  return missing()
}

function missingLabels(sheet: Omit<IdenaStandSheet, 'missingLabels'>): string[] {
  const labels: string[] = []
  const check = (field: PlanField, label: string) => {
    if (field.status === 'a-confirmer') labels.push(label)
  }
  check(sheet.hall, 'Hall du stand')
  check(sheet.islandOrStand, 'Îlot ou emplacement')
  check(sheet.standNumber, 'Numéro de stand')
  check(sheet.areaM2, 'Surface')
  check(sheet.dimensions, 'Cotes')
  check(sheet.dimensionUnit, 'Unité des cotes')
  if (sheet.neighborsStatus === 'a-confirmer') labels.push('Voisins')
  check(sheet.openSides, 'Côtés ouverts')
  check(sheet.hallHeight, 'Hauteur de hall')
  check(sheet.pavilionHeight, 'Hauteur de pavillon')
  return labels
}

function buildSheet(
  doc: PlanPdfDocument,
  matches: IdenaMatch[],
): IdenaStandSheet | null {
  const primary = pickPrimaryHit(doc, matches)
  if (!primary) return null
  const text = allText(doc)
  const island = findIsland(doc, primary.page, primary.item)
  const hall = hallFromIslandOrNearby(text, island, primary.page, primary.item)
  const standNumber = collectStandNumber(doc, primary.page, primary.item)
  const areaM2 = collectArea(doc, primary.item, primary.page)
  const dimensions = collectDimensions(doc, primary.item, primary.page)
  const dimensionUnit = collectUnit(doc, dimensions)
  const { neighbors, status } = collectNeighbors(doc, primary.page, primary.item)

  const base = {
    companyName: primary.item.str,
    hall,
    islandOrStand: island.value
      ? island
      : standNumber.status === 'lu'
        ? standNumber
        : missing(),
    standNumber,
    areaM2,
    dimensions,
    dimensionUnit,
    neighbors,
    neighborsStatus: status,
    openSides: missing(),
    hallHeight: missing(),
    pavilionHeight: missing(),
  }

  return { ...base, missingLabels: missingLabels(base) }
}

function buildWarnings(
  doc: PlanPdfDocument,
  kind: PlanDocKind,
  salon: PlanField,
  matches: IdenaMatch[],
): string[] {
  const warnings: string[] = []
  if (kind === 'scan') {
    warnings.push(
      'Ce PDF est un scan : aucun texte n’a pu être lu automatiquement. Les champs restent à confirmer.',
    )
  }
  if (kind === 'schema-sans-cote') {
    warnings.push(
      'Aucune cote n’est écrite sur ce plan. Les dimensions restent à confirmer.',
    )
  }
  if (salon.status !== 'lu') {
    warnings.push('Le nom du salon n’est pas écrit de façon lisible.')
  }
  const usable = usableMatches(matches)
  if (kind !== 'scan' && usable.length === 0) {
    warnings.push('IDENA n’a pas été trouvé dans le texte du PDF.')
  }
  if (kind !== 'carnet-cote' && usable.length > 1) {
    const pages = new Set(usable.map((m) => m.page))
    if (pages.size > 1) {
      warnings.push(
        `IDENA apparaît sur ${pages.size} pages. La fiche s’appuie sur le libellé le plus lisible.`,
      )
    }
  }
  if (doc.pageCount >= 3 && /production should not start before receipt of the final plan/i.test(allText(doc))) {
    warnings.push(
      'Le carnet indique d’attendre le plan final Business France avant production.',
    )
  }
  return warnings
}

/**
 * Analyse un plan déjà extrait. N’invente aucune cote : champ vide = à confirmer.
 */
export function analyzePlanDocument(doc: PlanPdfDocument): PlanAnalysis {
  const text = allText(doc)
  const kind = detectKind(doc, text)
  const textExtractable = itemCount(doc) > 0
  const salon = textExtractable ? identifySalon(text) : missing()
  const year = textExtractable ? identifyYear(text, salon) : missing()
  const hall = textExtractable ? identifyHalls(text) : missing()
  const idenaMatches = textExtractable ? findIdenaMatches(doc) : []
  const usable = usableMatches(idenaMatches)
  const sheet = usable.length > 0 ? buildSheet(doc, idenaMatches) : null
  const island = usable.length > 0 ? extractIslandLayout(doc) : null

  return {
    fileName: doc.fileName,
    pageCount: doc.pageCount,
    kind,
    kindLabel: kindLabel(kind),
    textExtractable,
    salon,
    year,
    hall,
    idenaFound: usable.length > 0,
    idenaMatches: usable,
    sheet,
    island,
    warnings: buildWarnings(doc, kind, salon, idenaMatches),
  }
}
