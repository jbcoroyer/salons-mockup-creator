import { describe, expect, it } from 'vitest'
import { analyzePlanDocument } from '@/lib/planBooklet/analyzePlanPdf'
import { extractIslandLayout } from '@/lib/planBooklet/extractIsland'
import { buildIslandScene } from '@/lib/planBooklet/islandLayout'
import { draftFromAnalysis } from '@/lib/planBooklet/sheetDraft'
import type { PlanPdfDocument } from '@/lib/planBooklet/types'
import vivAsia from '@/lib/planBooklet/fixtures/viv-asia-2027.json'
import planTechnique from '@/lib/planBooklet/fixtures/plan-technique-2023.json'
import planDePf from '@/lib/planBooklet/fixtures/plan-de-pf.json'

describe('îlot VIV Asia — cotes lues seulement', () => {
  it('lit l’îlot 5-1332, IDENA et les voisins cotés, sans inventer le milieu', () => {
    const island = extractIslandLayout(vivAsia as PlanPdfDocument)
    expect(island?.code).toBe('5-1332')
    expect(island?.width).toBe('800')
    expect(island?.depth).toBe('1900')
    expect(island?.partitionHeight.value).toBe('2,50 m')
    expect(island?.partitionThickness.value).toBe('8 cm')
    const idena = island?.booths.find((b) => b.isIdena)
    expect(idena?.width).toBe('400')
    expect(idena?.depth).toBe('400')
    const phode = island?.booths.find((b) => /PHODE/i.test(b.name))
    const here = island?.booths.find((b) => /HERE/i.test(b.name))
    expect(phode?.width).toBe('400')
    expect(phode?.depth).toBe('400')
    expect(here?.width).toBe('400')
    expect(here?.depth).toBe('400')
    const business = island?.booths.find((b) => /BUSINESS/i.test(b.name))
    expect(business?.width).toBeNull()
    expect(business?.depth).toBeNull()
    const real = island?.booths.find((b) => /REAL/i.test(b.name))
    expect(real?.depth).toBeNull()
  })

  it('place IDENA en bas à gauche, ouvert à gauche et en bas', () => {
    const draft = draftFromAnalysis(
      analyzePlanDocument(vivAsia as PlanPdfDocument),
    )
    const scene = buildIslandScene(draft)
    expect(scene.blockers).toEqual([])
    expect(scene.islandWidth).toBe(800)
    expect(scene.islandDepth).toBe(1900)
    expect(scene.wallHeight).toBe(250)
    const withoutHeight = draftFromAnalysis(
      analyzePlanDocument(vivAsia as PlanPdfDocument),
    )
    withoutHeight.partitionHeight = { value: '', origin: 'vide' }
    expect(buildIslandScene(withoutHeight).wallHeight).toBe(250)
    expect(withoutHeight.partitionHeight.value).toBe('')
    expect(scene.wallThickness).toBe(8)
    expect(scene.walls.length).toBeGreaterThan(2)
    expect(
      scene.walls.every(
        (wall) => Math.min(wall.width, wall.depth) === scene.wallThickness,
      ),
    ).toBe(true)
    const idena = scene.booths.find((b) => b.isIdena)
    expect(idena?.x).toBe(0)
    expect(idena?.z).toBe(0)
    expect(idena?.width).toBe(400)
    expect(idena?.depth).toBe(400)
    expect(idena?.openSides).toEqual(['gauche', 'bas'])
    const names = scene.booths.map((b) => b.name.toUpperCase())
    expect(names.some((n) => n.includes('PHODE'))).toBe(true)
    expect(names.some((n) => n.includes('HERE'))).toBe(true)
    expect(scene.pending.some((n) => /BUSINESS/i.test(n))).toBe(true)
    expect(scene.booths.some((b) => /NUQO/i.test(b.name))).toBe(false)
    expect(scene.fromPlan).toBe(true)
    expect(scene.walls.length).toBeGreaterThan(4)
    expect(scene.furniture.some((f) => f.kind === 'table-round')).toBe(true)
    expect(scene.furniture.some((f) => f.kind === 'chair')).toBe(true)
    expect(scene.furniture.some((f) => f.kind === 'counter')).toBe(true)
    expect(scene.furniture.some((f) => f.kind === 'storage')).toBe(true)
    expect(scene.labels.some((l) => /REAL DYM/i.test(l.name))).toBe(true)
    expect(scene.labels.some((l) => /NUTRI/i.test(l.name))).toBe(true)
    expect(scene.furniture.some((f) => f.kind === 'pod')).toBe(true)
    expect(scene.furniture.some((f) => f.kind === 'stool')).toBe(true)
    expect(scene.arcs.length).toBeGreaterThan(0)
    const rails = scene.walls.filter(
      (wall) => wall.depth > scene.islandDepth * 0.85 && wall.width < 20,
    )
    expect(rails.length).toBeGreaterThanOrEqual(2)
    const tables = scene.furniture.filter((f) => f.kind === 'table-round')
    expect(tables).toHaveLength(8)
    for (const table of tables) {
      const chairs = scene.furniture.filter(
        (f) =>
          f.kind === 'chair' &&
          Math.hypot(f.x - table.x, f.z - table.z) < 90,
      )
      expect(chairs).toHaveLength(3)
    }
    const squares = scene.furniture.filter((f) => f.kind === 'pod')
    expect(squares).toHaveLength(4)
    for (const table of squares) {
      const chairs = scene.furniture.filter(
        (f) =>
          f.kind === 'chair' &&
          Math.hypot(f.x - table.x, f.z - table.z) < 110,
      )
      expect(chairs).toHaveLength(2)
    }
    const idenaLabel = scene.labels.find((l) => l.isIdena)
    const phodeLabel = scene.labels.find((l) => /PHODE/i.test(l.name))
    const mgLabel = scene.labels.find((l) => /MG2MIX/i.test(l.name))
    const hereLabel = scene.labels.find((l) => /HERE/i.test(l.name))
    expect(idenaLabel?.x).toBeLessThan(scene.islandWidth / 2)
    expect(idenaLabel?.z).toBeGreaterThan(scene.islandDepth / 2)
    expect(mgLabel?.z).toBeLessThan(phodeLabel?.z ?? 0)
    expect(phodeLabel?.z).toBeLessThan(idenaLabel?.z ?? 0)
    expect(hereLabel?.x).toBeGreaterThan(scene.islandWidth / 2)
    expect(hereLabel?.z).toBeGreaterThan(scene.islandDepth / 2)
    for (const label of scene.labels) {
      expect(label.x).toBeGreaterThan(0)
      expect(label.x).toBeLessThan(scene.islandWidth)
    }
  })

  it('ne construit pas l’îlot si l’unité manque', () => {
    const draft = draftFromAnalysis(
      analyzePlanDocument(vivAsia as PlanPdfDocument),
    )
    draft.unit = { value: '', origin: 'vide' }
    const scene = buildIslandScene(draft)
    expect(scene.booths).toHaveLength(0)
    expect(scene.blockers.some((b) => /unité/i.test(b))).toBe(true)
  })
})

describe('autres plans — pas de cotes VIV Asia', () => {
  it('plan technique : stand seul seulement si hauteur et ouvertures sont saisies', () => {
    const draft = draftFromAnalysis(
      analyzePlanDocument(planTechnique as PlanPdfDocument),
    )
    const blocked = buildIslandScene(draft)
    expect(blocked.booths).toHaveLength(0)
    expect(blocked.blockers.length).toBeGreaterThan(0)

    draft.openSides = { value: 'avant', origin: 'modifie' }
    draft.partitionHeight = { value: '2,50 m', origin: 'modifie' }
    draft.partitionThickness = { value: '8 cm', origin: 'modifie' }
    const scene = buildIslandScene(draft)
    expect(scene.blockers).toEqual([])
    expect(scene.booths).toHaveLength(1)
    expect(scene.booths[0]?.width).toBe(400)
    expect(scene.booths[0]?.depth).toBe(900)
    expect(scene.fromPlan).toBe(false)
    expect(scene.furniture).toHaveLength(0)
  })

  it('Plan de PF : aucune 3D tant que les cotes manquent', () => {
    const draft = draftFromAnalysis(
      analyzePlanDocument(planDePf as PlanPdfDocument),
    )
    const scene = buildIslandScene(draft)
    expect(scene.booths).toHaveLength(0)
    expect(scene.blockers.length).toBeGreaterThan(0)
  })
})
