/**
 * Îlot 5-1332 lu sur le zoom du carnet VIV Asia 2027.
 * Positions en points PDF. Le calage utilise seulement les cotes d’îlot écrites.
 * Ne pas réutiliser pour un autre salon.
 */

export const VIV_ISLAND_PDF = {
  left: 280.6,
  right: 583.0,
  bottom: 283.9,
  top: 1002.0,
} as const

export type VivPlanWall = {
  pdfX: number
  pdfY: number
  pdfW: number
  pdfD: number
  /** Traverse d’allée : trait au sol, pour laisser l’allée ouverte. */
  low?: boolean
}
export type VivPlanArc = {
  pdfCx: number
  pdfCy: number
  pdfR: number
  pdfStart: number
  pdfEnd: number
}
export type VivPlanFurniture = {
  kind:
    | 'table-round'
    | 'table-snack'
    | 'chair'
    | 'stool'
    | 'bin'
    | 'storage'
    | 'pod'
    | 'counter'
    | 'fridge'
    | 'screen'
    | 'db'
  pdfX: number
  pdfY: number
  pdfW: number
  pdfD: number
  faceX?: number
  faceY?: number
}
export type VivPlanLabel = {
  name: string
  pdfX: number
  pdfY: number
  isIdena: boolean
}

/** Allée : deux traits relevés sur le dessin, calés ensuite sur les cotes d’îlot. */
const AISLE_LEFT = 406.6
const AISLE_RIGHT = 453.7
const AISLE_RAIL = 3.4

export const VIV_ISLAND_WALLS: VivPlanWall[] = [
  { pdfX: AISLE_LEFT, pdfY: 296.4, pdfW: AISLE_RAIL, pdfD: 693.2 },
  { pdfX: AISLE_RIGHT, pdfY: 296.4, pdfW: AISLE_RAIL, pdfD: 693.2 },
  { pdfX: AISLE_LEFT, pdfY: 991.0, pdfW: AISLE_RIGHT + AISLE_RAIL - AISLE_LEFT, pdfD: 1.6, low: true },
  { pdfX: AISLE_LEFT, pdfY: 995.4, pdfW: AISLE_RIGHT + AISLE_RAIL - AISLE_LEFT, pdfD: 1.6, low: true },
  { pdfX: AISLE_LEFT, pdfY: 999.2, pdfW: AISLE_RIGHT + AISLE_RAIL - AISLE_LEFT, pdfD: 1.8, low: true },
  { pdfX: AISLE_LEFT, pdfY: 285.0, pdfW: AISLE_RIGHT + AISLE_RAIL - AISLE_LEFT, pdfD: 1.8, low: true },
  { pdfX: AISLE_LEFT, pdfY: 288.8, pdfW: AISLE_RIGHT + AISLE_RAIL - AISLE_LEFT, pdfD: 1.6, low: true },
  { pdfX: AISLE_LEFT, pdfY: 293.2, pdfW: AISLE_RIGHT + AISLE_RAIL - AISLE_LEFT, pdfD: 1.6, low: true },
  { pdfX: 338.0, pdfY: 811.5, pdfW: AISLE_LEFT - 338.0, pdfD: 3.2 },
  { pdfX: AISLE_RIGHT + AISLE_RAIL, pdfY: 849.3, pdfW: 525.5 - (AISLE_RIGHT + AISLE_RAIL), pdfD: 3.2 },
  { pdfX: 375.4, pdfY: 735.9, pdfW: AISLE_LEFT - 375.4, pdfD: 3.2 },
  { pdfX: AISLE_RIGHT + AISLE_RAIL, pdfY: 735.9, pdfW: 525.5 - (AISLE_RIGHT + AISLE_RAIL), pdfD: 3.2 },
  { pdfX: 338.0, pdfY: 584.8, pdfW: AISLE_LEFT - 338.0, pdfD: 3.2 },
  { pdfX: AISLE_RIGHT + AISLE_RAIL, pdfY: 584.8, pdfW: 525.5 - (AISLE_RIGHT + AISLE_RAIL), pdfD: 3.2 },
  { pdfX: 338.0, pdfY: 433.6, pdfW: AISLE_LEFT - 338.0, pdfD: 3.2 },
  { pdfX: AISLE_RIGHT + AISLE_RAIL, pdfY: 433.6, pdfW: 525.5 - (AISLE_RIGHT + AISLE_RAIL), pdfD: 3.2 },
  { pdfX: 375.4, pdfY: 739.0, pdfW: 3.0, pdfD: 72.5 },
  { pdfX: 407.2, pdfY: 739.0, pdfW: 3.0, pdfD: 72.5 },
  { pdfX: 375.4, pdfY: 811.5, pdfW: 34.8, pdfD: 3.0 },
  { pdfX: 375.4, pdfY: 735.9, pdfW: 34.8, pdfD: 3.0 },
  { pdfX: 340.3, pdfY: 774.3, pdfW: 35.1, pdfD: 2.4 },
  { pdfX: 374.5, pdfY: 739.0, pdfW: 4.9, pdfD: 37.7 },
]

/** Cloison courbe de Business France, quart de cercle lu sur le PDF. */
export const VIV_ISLAND_ARCS: VivPlanArc[] = [
  {
    pdfCx: 375.4,
    pdfCy: 774.8,
    pdfR: 35.1,
    pdfStart: Math.PI,
    pdfEnd: Math.PI * 1.5,
  },
]

function roundTable(
  pdfX: number,
  pdfY: number,
  chairs: Array<[number, number]>,
): VivPlanFurniture[] {
  return [
    { kind: 'table-round', pdfX, pdfY, pdfW: 30.2, pdfD: 30.2 },
    ...chairs.map(([cx, cy]) => ({
      kind: 'chair' as const,
      pdfX: cx,
      pdfY: cy,
      pdfW: 17,
      pdfD: 19,
      faceX: pdfX,
      faceY: pdfY,
    })),
  ]
}

export const VIV_ISLAND_FURNITURE: VivPlanFurniture[] = [
  ...roundTable(391.1, 939.9, [
    [409.6, 929.7],
    [372.5, 929.7],
    [391.0, 961.7],
  ]),
  ...roundTable(391.1, 851.4, [
    [409.6, 841.2],
    [372.5, 841.2],
    [391.0, 873.2],
  ]),
  ...roundTable(472.7, 883.6, [
    [453.9, 873.4],
    [491.0, 873.4],
    [472.4, 905.4],
  ]),
  ...roundTable(472.7, 770.2, [
    [453.9, 760.0],
    [491.0, 760.0],
    [472.4, 792.0],
  ]),
  ...roundTable(391.1, 533.2, [
    [409.6, 523.0],
    [372.5, 523.0],
    [391.0, 555.0],
  ]),
  ...roundTable(472.7, 467.9, [
    [453.9, 457.6],
    [491.0, 457.6],
    [472.4, 489.6],
  ]),
  ...roundTable(391.1, 385.9, [
    [409.6, 375.7],
    [372.5, 375.7],
    [391.0, 407.7],
  ]),
  ...roundTable(472.7, 385.9, [
    [453.9, 375.7],
    [491.0, 375.7],
    [472.4, 407.7],
  ]),
  { kind: 'storage', pdfX: 294.7, pdfY: 978.0, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 294.7, pdfY: 866.0, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 294.7, pdfY: 467.2, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 294.7, pdfY: 297.1, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 569.0, pdfY: 988.8, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 569.0, pdfY: 818.7, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 569.0, pdfY: 554.1, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'storage', pdfX: 569.0, pdfY: 319.8, pdfW: 22.0, pdfD: 28.0 },
  { kind: 'stool', pdfX: 308.7, pdfY: 989.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 308.7, pdfY: 876.0, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 308.7, pdfY: 490.5, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 308.7, pdfY: 320.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 965.6, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 795.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 530.9, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 296.6, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'pod', pdfX: 293.8, pdfY: 698.7, pdfW: 26.5, pdfD: 28.3 },
  { kind: 'pod', pdfX: 293.8, pdfY: 623.1, pdfW: 26.5, pdfD: 28.4 },
  { kind: 'pod', pdfX: 569.7, pdfY: 700.5, pdfW: 26.5, pdfD: 28.4 },
  { kind: 'pod', pdfX: 569.7, pdfY: 625.0, pdfW: 26.5, pdfD: 28.3 },
  { kind: 'chair', pdfX: 322.0, pdfY: 699.4, pdfW: 14, pdfD: 14, faceX: 293.8, faceY: 698.7 },
  { kind: 'chair', pdfX: 324.0, pdfY: 683.8, pdfW: 14, pdfD: 14, faceX: 293.8, faceY: 698.7 },
  { kind: 'chair', pdfX: 322.0, pdfY: 623.9, pdfW: 14, pdfD: 14, faceX: 293.8, faceY: 623.1 },
  { kind: 'chair', pdfX: 324.0, pdfY: 608.2, pdfW: 14, pdfD: 14, faceX: 293.8, faceY: 623.1 },
  { kind: 'chair', pdfX: 541.5, pdfY: 699.9, pdfW: 14, pdfD: 14, faceX: 569.7, faceY: 700.5 },
  { kind: 'chair', pdfX: 539.6, pdfY: 715.5, pdfW: 14, pdfD: 14, faceX: 569.7, faceY: 700.5 },
  { kind: 'chair', pdfX: 541.5, pdfY: 624.3, pdfW: 14, pdfD: 14, faceX: 569.7, faceY: 625.0 },
  { kind: 'chair', pdfX: 539.6, pdfY: 639.9, pdfW: 14, pdfD: 14, faceX: 569.7, faceY: 625.0 },
  { kind: 'counter', pdfX: 293.5, pdfY: 784.7, pdfW: 18.0, pdfD: 37.8 },
  { kind: 'chair', pdfX: 319.8, pdfY: 775.0, pdfW: 13.3, pdfD: 13.3, faceX: 293.5, faceY: 784.7 },
  { kind: 'chair', pdfX: 319.8, pdfY: 794.0, pdfW: 13.3, pdfD: 13.3, faceX: 293.5, faceY: 784.7 },
  { kind: 'fridge', pdfX: 392.0, pdfY: 792.0, pdfW: 16.0, pdfD: 28.0 },
  { kind: 'fridge', pdfX: 357.9, pdfY: 757.3, pdfW: 28.0, pdfD: 22.0 },
  { kind: 'counter', pdfX: 418.6, pdfY: 723.2, pdfW: 22.7, pdfD: 16.0 },
  { kind: 'screen', pdfX: 392.0, pdfY: 748.0, pdfW: 16.0, pdfD: 10.0 },
  { kind: 'db', pdfX: 404.0, pdfY: 748.0, pdfW: 10.0, pdfD: 10.0 },
  { kind: 'table-snack', pdfX: 400.3, pdfY: 635.1, pdfW: 22.6, pdfD: 22.6 },
  { kind: 'table-snack', pdfX: 457.8, pdfY: 672.1, pdfW: 22.6, pdfD: 22.6 },
  { kind: 'stool', pdfX: 419.9, pdfY: 646.7, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 380.8, pdfY: 646.2, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 400.8, pdfY: 612.7, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 477.4, pdfY: 683.7, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 438.3, pdfY: 683.1, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 458.3, pdfY: 649.6, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'counter', pdfX: 431.8, pdfY: 588.6, pdfW: 28.0, pdfD: 8.0 },
  { kind: 'screen', pdfX: 344.6, pdfY: 580.3, pdfW: 18, pdfD: 6 },
  { kind: 'screen', pdfX: 439.4, pdfY: 601.4, pdfW: 16, pdfD: 6 },
  { kind: 'db', pdfX: 431.8, pdfY: 289.7, pdfW: 11.2, pdfD: 6.6 },
]

export const VIV_ISLAND_LABELS: VivPlanLabel[] = [
  { name: 'MG2MIX', pdfX: 248, pdfY: 914, isIdena: false },
  { name: 'CELTILAIT', pdfX: 612, pdfY: 933, isIdena: false },
  { name: 'BUSINESS FRANCE', pdfX: 236, pdfY: 775, isIdena: false },
  { name: 'SERVAL', pdfX: 612, pdfY: 800, isIdena: false },
  { name: 'REAL DYM', pdfX: 236, pdfY: 706, isIdena: false },
  { name: 'SYNETICS', pdfX: 616, pdfY: 706, isIdena: false },
  { name: 'NUTRI FUTURE', pdfX: 236, pdfY: 630, isIdena: false },
  { name: 'FERTILEO', pdfX: 616, pdfY: 630, isIdena: false },
  { name: 'LABORATOIRE PHODE', pdfX: 228, pdfY: 517, isIdena: false },
  { name: 'VALOREX', pdfX: 616, pdfY: 517, isIdena: false },
  { name: 'IDENA', pdfX: 248, pdfY: 366, isIdena: true },
  { name: 'HERE & THERE', pdfX: 616, pdfY: 366, isIdena: false },
]
