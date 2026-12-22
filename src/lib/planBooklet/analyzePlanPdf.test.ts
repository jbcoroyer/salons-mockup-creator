import { describe, expect, it } from 'vitest'
import { analyzePlanDocument } from '@/lib/planBooklet/analyzePlanPdf'
import type { PlanPdfDocument, PlanTextItem } from '@/lib/planBooklet/types'
import hallScan from '@/lib/planBooklet/fixtures/hall-plan-scan.json'
import planDePf from '@/lib/planBooklet/fixtures/plan-de-pf.json'
import planTechnique from '@/lib/planBooklet/fixtures/plan-technique-2023.json'
import vivAsia from '@/lib/planBooklet/fixtures/viv-asia-2027.json'

function item(
  str: string,
  x: number,
  y: number,
  height = 8,
): PlanTextItem {
  return { str, x, y, width: str.length * 4, height }
}

function doc(
  fileName: string,
  pages: PlanPdfDocument['pages'],
): PlanPdfDocument {
  return { fileName, pageCount: pages.length, pages }
}

describe('analyzePlanDocument — règles sans invention', () => {
  it('scan sans texte : champs à confirmer, pas d’IDENA inventé', () => {
    const analysis = analyzePlanDocument(
      doc('scan.pdf', [
        { pageNumber: 1, width: 800, height: 600, items: [] },
      ]),
    )
    expect(analysis.kind).toBe('scan')
    expect(analysis.idenaFound).toBe(false)
    expect(analysis.sheet).toBeNull()
    expect(analysis.salon.status).toBe('a-confirmer')
    expect(analysis.hall.status).toBe('a-confirmer')
  })

  it('schéma sans cote : Idena lu, dimensions à confirmer', () => {
    const analysis = analyzePlanDocument(
      doc('pf.pdf', [
        {
          pageNumber: 1,
          width: 1700,
          height: 992,
          items: [
            item('Idena', 988, 392, 15),
            item('法国伊迪纳', 972, 372, 15),
            item('6B04-1', 984, 352, 15),
            item('Business France', 1100, 403, 15),
            item('6B04-2', 1116, 343, 15),
          ],
        },
      ]),
    )
    expect(analysis.kind).toBe('schema-sans-cote')
    expect(analysis.salon.status).toBe('a-confirmer')
    expect(analysis.idenaFound).toBe(true)
    expect(analysis.sheet?.standNumber.value).toBe('6B04-1')
    expect(analysis.sheet?.dimensions.status).toBe('a-confirmer')
    expect(analysis.sheet?.areaM2.status).toBe('a-confirmer')
    expect(
      analysis.sheet?.neighbors.some((n) => /business france/i.test(n.name)),
    ).toBe(true)
  })

  it('plan technique : salon, hall, surface et cotes lues', () => {
    const analysis = analyzePlanDocument(
      doc('tech.pdf', [
        {
          pageNumber: 1,
          width: 842,
          height: 595,
          items: [
            item("SOMMET DE L'ELEVAGE 2023", 30, 567, 15),
            item('IDENA', 30, 542, 15),
            item('B61', 786, 542, 15),
            item('36 M²', 30, 521, 15),
            item('HALL 1', 763, 521, 15),
            item('4,00', 409, 173, 13),
            item('9,00', 494, 350, 13),
            item('4,00', 409, 492, 13),
            item('9,00', 349, 325, 13),
            item('1m', 76, 160, 8),
            item('3m', 138, 160, 8),
          ],
        },
      ]),
    )
    expect(analysis.salon.value).toBe('Sommet de l’Élevage')
    expect(analysis.year.value).toBe('2023')
    expect(analysis.hall.value).toBe('1')
    expect(analysis.sheet?.standNumber.value).toBe('B61')
    expect(analysis.sheet?.areaM2.value).toBe('36 m²')
    expect(analysis.sheet?.dimensions.value).toMatch(/4,00 × 9,00|9,00 × 4,00/)
    expect(analysis.sheet?.dimensionUnit.value).toBe('m')
    expect(analysis.sheet?.standNumber.status).toBe('lu')
    expect(analysis.sheet?.hallHeight.status).toBe('a-confirmer')
  })
})

describe('fixtures extraits des PDF store', () => {
  it('carnet VIV Asia : salon, hall 5, IDENA 16 m², 400 × 400, n° vide', () => {
    const analysis = analyzePlanDocument(vivAsia as PlanPdfDocument)
    expect(analysis.kind).toBe('carnet-cote')
    expect(analysis.salon.value).toBe('VIV Asia')
    expect(analysis.year.value).toBe('2027')
    expect(analysis.hall.value).toBe('1 et 5')
    expect(analysis.idenaFound).toBe(true)
    expect(analysis.sheet).not.toBeNull()
    expect(analysis.sheet?.areaM2.value).toBe('16 m²')
    expect(analysis.sheet?.dimensions.value).toBe('400 × 400')
    expect(analysis.sheet?.dimensionUnit.status).toBe('a-confirmer')
    expect(analysis.sheet?.standNumber.status).toBe('a-confirmer')
    expect(analysis.sheet?.standNumber.value).toBeNull()
    expect(analysis.sheet?.hall.value).toBe('5')
    expect(analysis.sheet?.islandOrStand.value).toBe('5-1332')
    expect(analysis.sheet?.hallHeight.status).toBe('a-confirmer')
    expect(analysis.sheet?.pavilionHeight.status).toBe('a-confirmer')
    expect(analysis.sheet?.openSides.status).toBe('a-confirmer')
    const neighborNames = (analysis.sheet?.neighbors ?? []).map((n) =>
      n.name.toUpperCase(),
    )
    expect(neighborNames.some((n) => n.includes('HERE'))).toBe(true)
    expect(neighborNames.some((n) => n.includes('PHODE'))).toBe(true)
    expect(neighborNames.some((n) => n.includes('NUQO'))).toBe(false)
    expect(neighborNames.some((n) => n.includes('CEETAL'))).toBe(false)
  })

  it('plan technique Sommet 2023', () => {
    const analysis = analyzePlanDocument(planTechnique as PlanPdfDocument)
    expect(analysis.salon.value).toBe('Sommet de l’Élevage')
    expect(analysis.year.value).toBe('2023')
    expect(analysis.sheet?.areaM2.value).toBe('36 m²')
    expect(analysis.sheet?.standNumber.value).toBe('B61')
    expect(analysis.sheet?.hall.value).toBe('1')
    expect(analysis.sheet?.dimensions.value).toMatch(/4,00/)
    expect(analysis.sheet?.dimensions.value).toMatch(/9,00/)
    expect(analysis.sheet?.neighbors.some((n) => /sommet/i.test(n.name))).toBe(
      false,
    )
  })

  it('Plan de PF : Idena sans cote inventée', () => {
    const analysis = analyzePlanDocument(planDePf as PlanPdfDocument)
    expect(analysis.kind).toBe('schema-sans-cote')
    expect(analysis.idenaFound).toBe(true)
    expect(analysis.sheet?.standNumber.value).toBe('6B04-1')
    expect(analysis.sheet?.dimensions.status).toBe('a-confirmer')
    expect(analysis.sheet?.areaM2.status).toBe('a-confirmer')
    expect(analysis.salon.status).toBe('a-confirmer')
    const bf = analysis.sheet?.neighbors.find((n) =>
      /business france/i.test(n.name),
    )
    expect(bf).toBeTruthy()
    expect(bf?.standNumber).toBe('6B04-2')
  })

  it('Hall plan EuroTier : scan, rien d’inventé', () => {
    const analysis = analyzePlanDocument(hallScan as PlanPdfDocument)
    expect(analysis.kind).toBe('scan')
    expect(analysis.textExtractable).toBe(false)
    expect(analysis.idenaFound).toBe(false)
    expect(analysis.sheet).toBeNull()
  })
})
