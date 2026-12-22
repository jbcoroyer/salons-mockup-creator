import type {
  FieldStatus,
  PlanAnalysis,
  PlanField,
  PlanNeighbor,
} from '@/lib/planBooklet/types'

/** Champ de fiche : vide = à confirmer, jamais prérempli par invention. */
export type DraftField = {
  value: string
  /** Lecture PDF, saisie utilisateur, ou encore vide. */
  origin: 'lu' | 'modifie' | 'vide'
}

export type DraftNeighbor = {
  id: string
  name: string
  relation: string
  standNumber: string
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
  neighbors: DraftNeighbor[]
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

function neighborFromRead(n: PlanNeighbor, index: number): DraftNeighbor {
  return {
    id: `lu-${index}-${n.name}`,
    name: n.name,
    relation: n.relation ?? '',
    standNumber: n.standNumber ?? '',
  }
}

/** Construit le brouillon éditable à partir de la lecture, sans ajouter de cote. */
export function draftFromAnalysis(analysis: PlanAnalysis): PlanSheetDraft {
  const sheet = analysis.sheet
  return {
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
    neighbors:
      sheet && sheet.neighborsStatus === 'lu'
        ? sheet.neighbors.map(neighborFromRead)
        : [],
  }
}

export function editDraftField(field: DraftField, next: string): DraftField {
  const value = next
  if (value.trim() === '') return { value: '', origin: 'vide' }
  if (field.origin === 'lu' && value === field.value) return field
  return { value, origin: 'modifie' }
}

export function fieldStatus(field: DraftField): FieldStatus | 'modifie' {
  if (!field.value.trim()) return 'a-confirmer'
  if (field.origin === 'modifie') return 'modifie'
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
