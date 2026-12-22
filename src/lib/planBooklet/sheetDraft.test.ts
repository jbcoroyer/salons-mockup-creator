import { describe, expect, it } from 'vitest'
import { analyzePlanDocument } from '@/lib/planBooklet/analyzePlanPdf'
import {
  draftFromAnalysis,
  editDraftField,
  missingLabelsFromDraft,
} from '@/lib/planBooklet/sheetDraft'
import type { PlanPdfDocument } from '@/lib/planBooklet/types'
import vivAsia from '@/lib/planBooklet/fixtures/viv-asia-2027.json'

describe('brouillon fiche — pas de cote inventée', () => {
  it('reprend les lectures VIV Asia et laisse vides les champs absents', () => {
    const analysis = analyzePlanDocument(vivAsia as PlanPdfDocument)
    const draft = draftFromAnalysis(analysis)
    expect(draft.salon.value).toBe('VIV Asia')
    expect(draft.area.value).toBe('16 m²')
    expect(draft.dimensions.value).toBe('400 × 400')
    expect(draft.unit.value).toBe('')
    expect(draft.standNumber.value).toBe('')
    expect(draft.hallHeight.value).toBe('')
    expect(draft.openSides.value).toBe('')
    expect(draft.neighbors.map((n) => n.name.toUpperCase()).join(' ')).toMatch(
      /PHODE/,
    )
    const missing = missingLabelsFromDraft(draft)
    expect(missing).toContain('Numéro de stand')
    expect(missing).toContain('Unité des cotes')
    expect(missing).not.toContain('Surface')
  })

  it('une saisie utilisateur ne invente rien tant que le champ est vide', () => {
    const empty = { value: '', origin: 'vide' as const }
    expect(editDraftField(empty, '   ').value).toBe('')
    const edited = editDraftField(empty, 'B12')
    expect(edited).toEqual({ value: 'B12', origin: 'modifie' })
  })
})
