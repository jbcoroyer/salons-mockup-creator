import { describe, expect, it } from 'vitest'
import { cahe2026 } from '@/presets'
import { getCatalogElement } from '@/catalog/elements'
import { presetNeedsCotesConfirmation } from '@/lib/presetCotes'
import {
  assertCahe0419Invariants,
  buildCahe0419EditorSeed,
  buildCahe0419Stand,
  CAHE_CASE,
} from './caseTestCahe0419'

describe('cas test CAHE 0419-1', () => {
  it('garde les cotes mur CAHE non figées', () => {
    expect(cahe2026.backWall.height).toBeUndefined()
    expect(cahe2026.sideWall.height).toBeUndefined()
    expect(presetNeedsCotesConfirmation(cahe2026)).toBe(true)
    expect(cahe2026.wallMaterial).toBe('lightWood')
    expect(cahe2026.superstructure?.branding).toBe('ChooseFrance')
  })

  it('expose le cadre 230×150 au catalogue', () => {
    const f = getCatalogElement('frame-230x150')
    expect(f?.width).toBe(230)
    expect(f?.height).toBe(150)
  })

  it('construit le stand modèle IDENA', () => {
    const stand = buildCahe0419Stand()
    expect(assertCahe0419Invariants(stand)).toBe(true)
    expect(stand.widthAxis).toBe(600)
    expect(stand.depthAxis).toBe(300)
    expect(stand.walls.some((w) => w.side === 'back')).toBe(true)
    expect(stand.walls.some((w) => w.side === 'left')).toBe(true)
    expect(stand.walls.every((w) => w.material === 'lightWood')).toBe(true)
  })

  it('seed éditeur cohérent', () => {
    const seed = buildCahe0419EditorSeed()
    expect(seed.projectName).toBe(CAHE_CASE.projectName)
    expect(seed.selectedPresetId).toBe('cahe-2026')
    expect(seed.areaM2).toBe(18)
    expect(seed.openCorner).toBe('front-right')
    expect(seed.stand.placedItems).toHaveLength(4)
    expect(seed.stand.furniture?.length).toBeGreaterThanOrEqual(5)
  })
})
