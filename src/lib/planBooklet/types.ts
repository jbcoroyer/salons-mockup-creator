/** Texte positionné extrait d’une page PDF (coordonnées PDF, origine bas-gauche). */
export type PlanTextItem = {
  str: string
  x: number
  y: number
  width: number
  height: number
}

export type PlanPdfPage = {
  pageNumber: number
  width: number
  height: number
  items: PlanTextItem[]
}

export type PlanPdfDocument = {
  fileName: string
  pageCount: number
  pages: PlanPdfPage[]
}

export type PlanDocKind =
  | 'carnet-cote'
  | 'plan-technique'
  | 'schema-sans-cote'
  | 'scan'
  | 'inconnu'

export type FieldStatus = 'lu' | 'a-confirmer'

export type PlanField = {
  /** Valeur lue, ou null si absente. */
  value: string | null
  status: FieldStatus
  /** Page PDF d’où vient la lecture, si connue. */
  page?: number
}

export type PlanNeighbor = {
  name: string
  /** Relation lue par position (ex. « à droite »), sinon omise. */
  relation?: string
  standNumber?: string
}

export type IdenaStandSheet = {
  companyName: string
  hall: PlanField
  islandOrStand: PlanField
  standNumber: PlanField
  areaM2: PlanField
  dimensions: PlanField
  dimensionUnit: PlanField
  neighbors: PlanNeighbor[]
  neighborsStatus: FieldStatus
  openSides: PlanField
  hallHeight: PlanField
  pavilionHeight: PlanField
  missingLabels: string[]
}

export type IdenaMatch = {
  page: number
  label: string
  x: number
  y: number
  height: number
}

export type PlanAnalysis = {
  fileName: string
  pageCount: number
  kind: PlanDocKind
  kindLabel: string
  textExtractable: boolean
  salon: PlanField
  year: PlanField
  hall: PlanField
  idenaFound: boolean
  idenaMatches: IdenaMatch[]
  sheet: IdenaStandSheet | null
  warnings: string[]
}
