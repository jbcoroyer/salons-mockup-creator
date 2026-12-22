import type {
  FieldStatus,
  IslandBoothRead,
  PlanAnalysis,
  PlanField,
  PlanNeighbor,
} from '@/lib/planBooklet/types'
import { isVivAsia2027Carnet } from '@/lib/planBooklet/userConfirmations'

/** Champ de fiche : vide = à confirmer, jamais prérempli par invention. */
export type DraftField = {
  value: string
  /** Lecture PDF, confirmation utilisateur déjà donnée, saisie, ou encore vide. */
  origin: 'lu' | 'confirme' | 'modifie' | 'vide'
}

export type DraftNeighbor = {
  id: string
  name: string
  relation: string
  standNumber: string
}

export type DraftBooth = {
  id: string
  name: string
  isIdena: boolean
  area: string
  width: string
  depth: string
  pdfX: number
  pdfY: number
}

export type PlanSheetDraft = {
  salon: DraftField
  year: DraftField
  hallDoc: DraftField
  hallStand: DraftField
  island: DraftField
  standNumber: DraftField
  area: DraftField
  dimensions: DraftField
  unit: DraftField
  openSides: DraftField
  hallHeight: DraftField
  pavilionHeight: DraftField
  partitionHeight: DraftField
  partitionThickness: DraftField
  islandWidth: DraftField
  islandDepth: DraftField
  neighbors: DraftNeighbor[]
  booths: DraftBooth[]
}

function fromPlanField(field: PlanField): DraftField {
  const value = field.value?.trim() ?? ''
  if (!value || field.status === 'a-confirmer') {
    return { value: '', origin: 'vide' }
  }
  return { value, origin: 'lu' }
}

function emptyField(): DraftField {
  return { value: '', origin: 'vide' }
}

function confirmed(value: string): DraftField {
  return { value, origin: 'confirme' }
}

function fromRead(value: string | null | undefined): DraftField {
  const v = value?.trim() ?? ''
  if (!v) return emptyField()
  return { value: v, origin: 'lu' }
}

function neighborFromRead(n: PlanNeighbor, index: number): DraftNeighbor {
  return {
    id: `lu-${index}-${n.name}`,
    name: n.name,
    relation: n.relation ?? '',
    standNumber: n.standNumber ?? '',
  }
}

function boothFromRead(b: IslandBoothRead, index: number): DraftBooth {
  return {
    id: `b-${index}-${b.name}`,
    name: b.name,
    isIdena: b.isIdena,
    area: b.areaM2 ? `${b.areaM2} m²` : '',
    width: b.width ?? '',
    depth: b.depth ?? '',
    pdfX: b.pdfX,
    pdfY: b.pdfY,
  }
}

/** Construit le brouillon éditable à partir de la lecture, sans ajouter de cote. */
export function draftFromAnalysis(analysis: PlanAnalysis): PlanSheetDraft {
  const sheet = analysis.sheet
  const island = analysis.island
  const draft: PlanSheetDraft = {
    salon: fromPlanField(analysis.salon),
    year: fromPlanField(analysis.year),
    hallDoc: fromPlanField(analysis.hall),
    hallStand: sheet ? fromPlanField(sheet.hall) : emptyField(),
    island: sheet ? fromPlanField(sheet.islandOrStand) : emptyField(),
    standNumber: sheet ? fromPlanField(sheet.standNumber) : emptyField(),
    area: sheet ? fromPlanField(sheet.areaM2) : emptyField(),
    dimensions: sheet ? fromPlanField(sheet.dimensions) : emptyField(),
    unit: sheet ? fromPlanField(sheet.dimensionUnit) : emptyField(),
    openSides: sheet ? fromPlanField(sheet.openSides) : emptyField(),
    hallHeight: sheet ? fromPlanField(sheet.hallHeight) : emptyField(),
    pavilionHeight: sheet ? fromPlanField(sheet.pavilionHeight) : emptyField(),
    partitionHeight: island ? fromPlanField(island.partitionHeight) : emptyField(),
    partitionThickness: island
      ? fromPlanField(island.partitionThickness)
      : emptyField(),
    islandWidth: island ? fromRead(island.width) : emptyField(),
    islandDepth: island ? fromRead(island.depth) : emptyField(),
    neighbors:
      sheet && sheet.neighborsStatus === 'lu'
        ? sheet.neighbors.map(neighborFromRead)
        : [],
    booths: island ? island.booths.map(boothFromRead) : [],
  }

  // Confirmations déjà données pour CE carnet seulement.
  if (isVivAsia2027Carnet(analysis)) {
    if (!draft.area.value.trim()) draft.area = confirmed('16 m²')
    if (!draft.dimensions.value.trim()) draft.dimensions = confirmed('400 × 400')
    draft.unit = confirmed('cm')
    draft.openSides = confirmed('gauche et bas')
  }

  return draft
}

export function editDraftField(field: DraftField, next: string): DraftField {
  const value = next
  if (value.trim() === '') return { value: '', origin: 'vide' }
  if (
    (field.origin === 'lu' || field.origin === 'confirme') &&
    value === field.value
  ) {
    return field
  }
  return { value, origin: 'modifie' }
}

export function fieldStatus(field: DraftField): FieldStatus | 'modifie' | 'confirme' {
  if (!field.value.trim()) return 'a-confirmer'
  if (field.origin === 'modifie') return 'modifie'
  if (field.origin === 'confirme') return 'confirme'
  return 'lu'
}

export function missingLabelsFromDraft(draft: PlanSheetDraft): string[] {
  const labels: string[] = []
  const check = (field: DraftField, label: string) => {
    if (!field.value.trim()) labels.push(label)
  }
  check(draft.salon, 'Salon')
  check(draft.year, 'Année')
  check(draft.hallDoc, 'Hall écrit')
  check(draft.hallStand, 'Hall du stand')
  check(draft.island, 'Îlot ou emplacement')
  check(draft.standNumber, 'Numéro de stand')
  check(draft.area, 'Surface')
  check(draft.dimensions, 'Cotes')
  check(draft.unit, 'Unité des cotes')
  check(draft.openSides, 'Côtés ouverts')
  check(draft.partitionHeight, 'Hauteur des cloisons')
  check(draft.hallHeight, 'Hauteur de hall')
  check(draft.pavilionHeight, 'Hauteur de pavillon')
  if (draft.neighbors.length === 0 || draft.neighbors.every((n) => !n.name.trim())) {
    labels.push('Voisins')
  }
  return labels
}

export function newNeighborId(): string {
  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function newBoothId(): string {
  return `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
