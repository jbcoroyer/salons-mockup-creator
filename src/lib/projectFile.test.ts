import { describe, expect, it } from 'vitest'
import { createStudioStand } from '@/lib/standGeometry'
import { vivAsia2027 } from '@/presets'
import type { ProjectSnapshot } from '@/lib/projectTypes'
import type { VisualAsset } from '@/lib/assets'
import {
  PROJECT_FILE_VERSION,
  buildProjectFile,
  parseProjectFile,
  projectFileToAssets,
  projectFileToSnapshot,
  serializeProjectFile,
} from '@/lib/projectFile'

function sampleSnapshot(): ProjectSnapshot {
  const stand = createStudioStand({
    preset: vivAsia2027,
    widthCm: 600,
    depthCm: 300,
    openCorner: 'front-right',
    companyName: 'IDENA',
  })
  stand.placedItems = [
    {
      id: 'item-1',
      catalogId: 'frame-80x120',
      attachedToWallId: stand.walls[0]!.id,
      x: 40,
      y: 100,
      rotation: 0,
      fit: 'contain',
      offset: [0, 0],
      scale: 1,
      locked: false,
      hidden: false,
      assetId: 'asset-1',
    },
  ]
  stand.furniture = [
    {
      id: 'furn-1',
      catalogId: 'table-round-80',
      x: 0,
      z: -40,
      rotationY: 0,
      locked: false,
      hidden: false,
    },
  ]
  stand.lights = [
    {
      id: 'light-1',
      catalogId: 'spot-plafond',
      x: 40,
      y: 245,
      z: -20,
      rotationY: 0,
      intensity: 80,
      kelvin: 3000,
      beamDeg: 35,
      locked: false,
      hidden: false,
    },
  ]
  return {
    id: 'proj-test',
    name: 'Test CAHE',
    updatedAt: 1_700_000_000_000,
    createdAt: 1_700_000_000_000,
    selectedPresetId: vivAsia2027.id,
    areaM2: 18,
    openCorner: 'front-right',
    stand,
    assetIds: ['asset-1'],
    showGrid: false,
    showAxes: false,
    showUpperStructure: true,
    showBleedOverlay: false,
    cameraMode: 'iso',
  }
}

const sampleAsset: VisualAsset = {
  id: 'asset-1',
  name: 'visuel.png',
  mime: 'image/png',
  sourceKey: 'visuel.png|12|1',
  originalWidth: 100,
  originalHeight: 80,
  displayUrl: 'data:image/png;base64,iVBORw0KGgo=',
  displayWidth: 100,
  displayHeight: 80,
  createdAt: 1_700_000_000_000,
}

describe('projectFile round-trip', () => {
  it('sérialise stand + items mur + mobilier + refs visuels', async () => {
    const snap = sampleSnapshot()
    const file = await buildProjectFile(snap, { 'asset-1': sampleAsset }, {
      includePreviews: false,
    })
    expect(file.format).toBe('studio-stand')
    expect(file.version).toBe(PROJECT_FILE_VERSION)
    expect(file.project.stand.placedItems).toHaveLength(1)
    expect(file.project.stand.furniture).toHaveLength(1)
    expect(file.project.stand.furniture[0]?.catalogId).toBe('table-round-80')
    expect(file.project.stand.lights).toHaveLength(1)
    expect(file.project.stand.lights[0]?.catalogId).toBe('spot-plafond')
    expect(file.project.stand.lights[0]?.kelvin).toBe(3000)
    expect(file.assets[0]?.id).toBe('asset-1')
    expect(file.assets[0]?.sourceKey).toBe(sampleAsset.sourceKey)
  })

  it('JSON → parse → snapshot identique (round-trip)', async () => {
    const snap = sampleSnapshot()
    const file = await buildProjectFile(snap, { 'asset-1': sampleAsset }, {
      includePreviews: false,
    })
    const json = serializeProjectFile(file)
    const again = parseProjectFile(json)
    const restored = projectFileToSnapshot(again)

    expect(restored.id).toBe(snap.id)
    expect(restored.name).toBe(snap.name)
    expect(restored.areaM2).toBe(18)
    expect(restored.openCorner).toBe('front-right')
    expect(restored.cameraMode).toBe('iso')
    expect(restored.stand.widthAxis).toBe(snap.stand.widthAxis)
    expect(restored.stand.depthAxis).toBe(snap.stand.depthAxis)
    expect(restored.stand.walls).toHaveLength(snap.stand.walls.length)
    expect(restored.stand.placedItems?.[0]?.catalogId).toBe('frame-80x120')
    expect(restored.stand.placedItems?.[0]?.assetId).toBe('asset-1')
    expect(restored.stand.furniture?.[0]?.catalogId).toBe('table-round-80')
    expect(restored.stand.lights?.[0]?.catalogId).toBe('spot-plafond')
    expect(restored.stand.lights?.[0]?.intensity).toBe(80)
    expect(restored.assetIds).toEqual(['asset-1'])

    const assets = projectFileToAssets(again)
    expect(assets['asset-1']?.name).toBe('visuel.png')
    expect(assets['asset-1']?.sourceKey).toBe(sampleAsset.sourceKey)
  })

  it('rejette un JSON hors schéma', () => {
    expect(() => parseProjectFile('{"format":"nope"}')).toThrow(/incompatible/i)
    expect(() => parseProjectFile('not-json')).toThrow(/invalide/i)
  })
})
