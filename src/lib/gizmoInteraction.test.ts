import { afterEach, describe, expect, it } from 'vitest'
import {
  GIZMO_SCREEN_SIZE,
  isGizmoBusy,
  isGizmoPointerTarget,
  registerGizmoControls,
  resetGizmoInteractionForTests,
  selectUnlessGizmoBusy,
  setGizmoBusy,
} from './gizmoInteraction'

describe('gizmoInteraction', () => {
  afterEach(() => {
    resetGizmoInteractionForTests()
  })

  it('GIZMO_SCREEN_SIZE reste un facteur écran (~1), pas des cm', () => {
    expect(GIZMO_SCREEN_SIZE).toBeGreaterThan(0.5)
    expect(GIZMO_SCREEN_SIZE).toBeLessThan(3)
  })

  it('isGizmoPointerTarget si axis survolé', () => {
    registerGizmoControls({ axis: 'X' })
    expect(isGizmoPointerTarget()).toBe(true)
  })

  it('isGizmoPointerTarget garde une grâce après perte d’axis', () => {
    registerGizmoControls({ axis: 'Z' })
    expect(isGizmoPointerTarget()).toBe(true)
    registerGizmoControls({ axis: null })
    expect(isGizmoPointerTarget()).toBe(true)
  })

  it('isGizmoPointerTarget si busy (drag)', () => {
    setGizmoBusy(true)
    expect(isGizmoBusy()).toBe(true)
    expect(isGizmoPointerTarget()).toBe(true)
  })

  it('selectUnlessGizmoBusy ignore si axis actif', () => {
    let called = 0
    registerGizmoControls({ axis: 'Z' })
    selectUnlessGizmoBusy(() => {
      called += 1
    })
    expect(called).toBe(0)
  })

  it('selectUnlessGizmoBusy appelle si idle', () => {
    let called = 0
    selectUnlessGizmoBusy(() => {
      called += 1
    })
    expect(called).toBe(1)
  })
})
