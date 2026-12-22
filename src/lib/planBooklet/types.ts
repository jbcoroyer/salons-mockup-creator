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

/** Stand lu sur l’îlot : cotes seulement si elles sont écrites à côté. */
export type IslandBoothRead = {
  name: string
  isIdena: boolean
  areaM2: string | null
  /** Largeur écrite, unité encore celle du plan. */
  width: string | null
  /** Profondeur écrite. */
  depth: string | null
  pdfX: number
  pdfY: number
}

export type IslandLayoutRead = {
  code: string | null
  page: number
  width: string | null
  depth: string | null
  partitionHeight: PlanField
  partitionThickness: PlanField
  booths: IslandBoothRead[]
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
  /** Îlot du stand, ou null si le plan ne permet pas de le lire. */
  island: IslandLayoutRead | null
  warnings: string[]
}
