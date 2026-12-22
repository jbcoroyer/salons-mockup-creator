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

export type VivPlanWall = { pdfX: number; pdfY: number; pdfW: number; pdfD: number }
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

export const VIV_ISLAND_WALLS: VivPlanWall[] = [
  {
    "pdfX": 430.2,
    "pdfY": 295.2,
    "pdfW": 3.1,
    "pdfD": 292.6
  },
  {
    "pdfX": 430.2,
    "pdfY": 735.9,
    "pdfW": 3.1,
    "pdfD": 254.8
  },
  {
    "pdfX": 411.1,
    "pdfY": 283.9,
    "pdfW": 41.2,
    "pdfD": 11.3
  },
  {
    "pdfX": 411.1,
    "pdfY": 990.7,
    "pdfW": 41.2,
    "pdfD": 11.3
  },
  {
    "pdfX": 338,
    "pdfY": 433.6,
    "pdfW": 92.2,
    "pdfD": 3
  },
  {
    "pdfX": 433.3,
    "pdfY": 433.6,
    "pdfW": 92.2,
    "pdfD": 3
  },
  {
    "pdfX": 338,
    "pdfY": 584.8,
    "pdfW": 92.2,
    "pdfD": 3
  },
  {
    "pdfX": 433.3,
    "pdfY": 584.8,
    "pdfW": 92.2,
    "pdfD": 3
  },
  {
    "pdfX": 338,
    "pdfY": 811.5,
    "pdfW": 92.2,
    "pdfD": 3
  },
  {
    "pdfX": 433.3,
    "pdfY": 849.3,
    "pdfW": 92.2,
    "pdfD": 3
  },
  {
    "pdfX": 433.3,
    "pdfY": 735.9,
    "pdfW": 92.2,
    "pdfD": 3.1
  },
  {
    "pdfX": 375.4,
    "pdfY": 735.9,
    "pdfW": 54.8,
    "pdfD": 3.1
  },
  {
    "pdfX": 374.5,
    "pdfY": 739,
    "pdfW": 4.9,
    "pdfD": 37.7
  }
]

export const VIV_ISLAND_FURNITURE: VivPlanFurniture[] = [
  { kind: 'table-round', pdfX: 472.7, pdfY: 770.2, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 453.9, pdfY: 760, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 770.2 },
  { kind: 'chair', pdfX: 491, pdfY: 760, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 770.2 },
  { kind: 'chair', pdfX: 472.4, pdfY: 792, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 770.2 },
  { kind: 'chair', pdfX: 467.6, pdfY: 794.1, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 770.2 },
  { kind: 'table-round', pdfX: 391.1, pdfY: 533.2, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 409.6, pdfY: 523, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 533.2 },
  { kind: 'chair', pdfX: 372.5, pdfY: 523, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 533.2 },
  { kind: 'chair', pdfX: 391, pdfY: 555, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 533.2 },
  { kind: 'chair', pdfX: 395.9, pdfY: 510.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 533.2 },
  { kind: 'table-round', pdfX: 472.7, pdfY: 467.9, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 453.9, pdfY: 457.6, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 467.9 },
  { kind: 'chair', pdfX: 491, pdfY: 457.6, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 467.9 },
  { kind: 'chair', pdfX: 472.4, pdfY: 489.6, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 467.9 },
  { kind: 'table-round', pdfX: 391.1, pdfY: 385.9, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 409.6, pdfY: 375.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 385.9 },
  { kind: 'chair', pdfX: 372.5, pdfY: 375.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 385.9 },
  { kind: 'chair', pdfX: 391, pdfY: 407.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 385.9 },
  { kind: 'chair', pdfX: 395.9, pdfY: 359.5, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 385.9 },
  { kind: 'table-round', pdfX: 472.7, pdfY: 385.9, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 453.9, pdfY: 375.7, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 385.9 },
  { kind: 'chair', pdfX: 491, pdfY: 375.7, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 385.9 },
  { kind: 'chair', pdfX: 472.4, pdfY: 407.7, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 385.9 },
  { kind: 'chair', pdfX: 467.6, pdfY: 359.5, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 385.9 },
  { kind: 'table-round', pdfX: 391.1, pdfY: 851.4, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 409.6, pdfY: 841.2, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 851.4 },
  { kind: 'chair', pdfX: 372.5, pdfY: 841.2, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 851.4 },
  { kind: 'chair', pdfX: 391, pdfY: 873.2, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 851.4 },
  { kind: 'table-round', pdfX: 472.7, pdfY: 883.6, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 453.9, pdfY: 873.4, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 883.6 },
  { kind: 'chair', pdfX: 491, pdfY: 873.4, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 883.6 },
  { kind: 'chair', pdfX: 472.4, pdfY: 905.4, pdfW: 17, pdfD: 19, faceX: 472.7, faceY: 883.6 },
  { kind: 'table-round', pdfX: 391.1, pdfY: 939.9, pdfW: 30.2, pdfD: 30.2 },
  { kind: 'chair', pdfX: 409.6, pdfY: 929.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 939.9 },
  { kind: 'chair', pdfX: 372.5, pdfY: 929.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 939.9 },
  { kind: 'chair', pdfX: 395.9, pdfY: 933.2, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 939.9 },
  { kind: 'chair', pdfX: 391, pdfY: 961.7, pdfW: 17, pdfD: 19, faceX: 391.1, faceY: 939.9 },
  { kind: 'table-snack', pdfX: 400.3, pdfY: 635.1, pdfW: 22.6, pdfD: 22.6 },
  { kind: 'table-snack', pdfX: 457.8, pdfY: 672.1, pdfW: 22.6, pdfD: 22.6 },
  { kind: 'stool', pdfX: 554.9, pdfY: 795.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 322, pdfY: 699.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 322, pdfY: 623.9, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 541.5, pdfY: 699.9, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 541.5, pdfY: 624.3, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 419.9, pdfY: 646.7, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 380.8, pdfY: 646.2, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 400.8, pdfY: 612.7, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 319.8, pdfY: 775, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 319.8, pdfY: 794, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 477.4, pdfY: 683.7, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 438.3, pdfY: 683.1, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 458.3, pdfY: 649.6, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 440, pdfY: 724.5, pdfW: 13.6, pdfD: 13.6 },
  { kind: 'stool', pdfX: 308.7, pdfY: 989.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 965.6, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 530.9, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 554.9, pdfY: 296.6, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 308.7, pdfY: 320.4, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 308.7, pdfY: 490.5, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'stool', pdfX: 308.7, pdfY: 876, pdfW: 13.3, pdfD: 13.3 },
  { kind: 'bin', pdfX: 496.4, pdfY: 778.8, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 324, pdfY: 683.8, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 324, pdfY: 608.2, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 367.1, pdfY: 541.8, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 496.4, pdfY: 476.4, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 362.4, pdfY: 792.8, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 367.1, pdfY: 394.5, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 496.4, pdfY: 394.5, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 367.1, pdfY: 860, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 496.4, pdfY: 892.2, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 539.6, pdfY: 715.5, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 539.6, pdfY: 639.9, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 382.8, pdfY: 722.7, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'bin', pdfX: 367.1, pdfY: 948.5, pdfW: 11.3, pdfD: 11.3 },
  { kind: 'storage', pdfX: 294.7, pdfY: 966.1, pdfW: 28.3, pdfD: 26.5 },
  { kind: 'storage', pdfX: 294.7, pdfY: 852.7, pdfW: 28.3, pdfD: 26.5 },
  { kind: 'storage', pdfX: 294.7, pdfY: 467.2, pdfW: 28.3, pdfD: 26.5 },
  { kind: 'storage', pdfX: 294.7, pdfY: 297.1, pdfW: 28.3, pdfD: 26.5 },
  { kind: 'storage', pdfX: 568.8, pdfY: 988.8, pdfW: 28.4, pdfD: 26.5 },
  { kind: 'storage', pdfX: 568.8, pdfY: 818.7, pdfW: 28.4, pdfD: 26.5 },
  { kind: 'storage', pdfX: 568.8, pdfY: 554.1, pdfW: 28.4, pdfD: 26.5 },
  { kind: 'storage', pdfX: 568.8, pdfY: 319.8, pdfW: 28.4, pdfD: 26.5 },
  { kind: 'pod', pdfX: 293.8, pdfY: 698.7, pdfW: 26.5, pdfD: 28.3 },
  { kind: 'pod', pdfX: 293.8, pdfY: 623.1, pdfW: 26.5, pdfD: 28.4 },
  { kind: 'pod', pdfX: 569.7, pdfY: 700.5, pdfW: 26.5, pdfD: 28.4 },
  { kind: 'pod', pdfX: 569.7, pdfY: 625, pdfW: 26.5, pdfD: 28.3 },
  { kind: 'counter', pdfX: 293.5, pdfY: 784.7, pdfW: 24.7, pdfD: 37.8 },
  { kind: 'fridge', pdfX: 420.1, pdfY: 792, pdfW: 20.2, pdfD: 38.9 },
  { kind: 'fridge', pdfX: 357.9, pdfY: 757.3, pdfW: 35.2, pdfD: 34 },
  { kind: 'counter', pdfX: 418.6, pdfY: 723.2, pdfW: 22.7, pdfD: 22.7 },
  { kind: 'screen', pdfX: 344.6, pdfY: 580.3, pdfW: 18, pdfD: 4 },
  { kind: 'screen', pdfX: 371.1, pdfY: 593.6, pdfW: 18, pdfD: 4 },
  { kind: 'screen', pdfX: 439.4, pdfY: 601.4, pdfW: 16, pdfD: 4 },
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
