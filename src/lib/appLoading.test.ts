import { beforeEach, describe, expect, it } from 'vitest'
import {
  selectLoadingActive,
  selectLoadingPercent,
  selectLoadingPrimary,
  useAppLoading,
} from '@/lib/appLoading'

describe('appLoading', () => {
  beforeEach(() => {
    useAppLoading.getState().clear()
  })

  it('begin / end active le chargement', () => {
    expect(selectLoadingActive(useAppLoading.getState())).toBe(false)
    useAppLoading.getState().begin('a', 'hydrate', 'Préparation…')
    expect(selectLoadingActive(useAppLoading.getState())).toBe(true)
    expect(selectLoadingPrimary(useAppLoading.getState())?.label).toBe(
      'Préparation…',
    )
    useAppLoading.getState().end('a')
    expect(selectLoadingActive(useAppLoading.getState())).toBe(false)
  })

  it('priorise import projet sur scène', () => {
    useAppLoading
      .getState()
      .begin('scene', 'scene', 'Chargement de la scène…', 40)
    useAppLoading
      .getState()
      .begin('imp', 'project-import', 'Import du projet…')
    expect(selectLoadingPrimary(useAppLoading.getState())?.kind).toBe(
      'project-import',
    )
  })

  it('priorise glb meuble sur scène', () => {
    useAppLoading
      .getState()
      .begin('scene', 'scene', 'Chargement de la scène…', 40)
    useAppLoading
      .getState()
      .begin('glb', 'glb', 'Ajout — Chaise…')
    expect(selectLoadingPrimary(useAppLoading.getState())?.kind).toBe('glb')
  })

  it('moyenne les pourcentages connus', () => {
    useAppLoading.getState().begin('a', 'scene', 'Scène…', 20)
    useAppLoading.getState().begin('b', 'glb', 'Modèles…', 80)
    expect(selectLoadingPercent(useAppLoading.getState())).toBe(50)
  })

  it('indéterminé sans percent', () => {
    useAppLoading.getState().begin('a', 'hydrate', 'Préparation…')
    expect(selectLoadingPercent(useAppLoading.getState())).toBeUndefined()
  })

  it('update ajuste label et percent', () => {
    useAppLoading.getState().begin('scene', 'scene', 'Scène…', 10)
    useAppLoading.getState().update('scene', {
      label: 'Modèles 3D…',
      percent: 75,
    })
    const p = selectLoadingPrimary(useAppLoading.getState())
    expect(p?.label).toBe('Modèles 3D…')
    expect(p?.percent).toBe(75)
  })
})
