import { describe, expect, it } from 'vitest'
import { analyzePlanDocument } from '@/lib/planBooklet/analyzePlanPdf'
import {
  draftFromAnalysis,
  editDraftField,
  missingLabelsFromDraft,
} from '@/lib/planBooklet/sheetDraft'
import type { PlanPdfDocument } from '@/lib/planBooklet/types'
import vivAsia from '@/lib/planBooklet/fixtures/viv-asia-2027.json'
import planTechnique from '@/lib/planBooklet/fixtures/plan-technique-2023.json'
import planDePf from '@/lib/planBooklet/fixtures/plan-de-pf.json'

describe('brouillon fiche — pas de cote inventée', () => {
  it('reprend les lectures VIV Asia et préremplit seulement les confirmations de ce carnet', () => {
    const analysis = analyzePlanDocument(vivAsia as PlanPdfDocument)
    const draft = draftFromAnalysis(analysis)
    expect(draft.salon.value).toBe('VIV Asia')
    expect(draft.area.value).toBe('16 m²')
    expect(draft.dimensions.value).toBe('400 × 400')
    expect(draft.unit.value).toBe('cm')
    expect(draft.unit.origin).toBe('confirme')
    expect(draft.openSides.value).toBe('gauche et bas')
    expect(draft.openSides.origin).toBe('confirme')
    expect(draft.standNumber.value).toBe('')
    expect(draft.hallHeight.value).toBe('')
    expect(draft.pavilionHeight.value).toBe('')
    expect(draft.partitionHeight.value).toBe('2,50 m')
    expect(draft.neighbors.map((n) => n.name.toUpperCase()).join(' ')).toMatch(
      /PHODE/,
    )
    const missing = missingLabelsFromDraft(draft)
    expect(missing).toContain('Numéro de stand')
    expect(missing).toContain('Hauteur de hall')
    expect(missing).not.toContain('Unité des cotes')
    expect(missing).not.toContain('Surface')
  })

  it('ne préremplit pas l’unité ni les côtés ouverts sur un autre plan', () => {
    const tech = draftFromAnalysis(
      analyzePlanDocument(planTechnique as PlanPdfDocument),
    )
    expect(tech.unit.value).toBe('m')
    expect(tech.unit.origin).toBe('lu')
    expect(tech.openSides.value).toBe('')
    expect(tech.dimensions.value).toMatch(/4,00/)

    const pf = draftFromAnalysis(analyzePlanDocument(planDePf as PlanPdfDocument))
    expect(pf.unit.value).toBe('')
    expect(pf.openSides.value).toBe('')
    expect(pf.dimensions.value).toBe('')
  })

  it('une saisie utilisateur ne invente rien tant que le champ est vide', () => {
    const empty = { value: '', origin: 'vide' as const }
    expect(editDraftField(empty, '   ').value).toBe('')
    const edited = editDraftField(empty, 'B12')
    expect(edited).toEqual({ value: 'B12', origin: 'modifie' })
  })
})
