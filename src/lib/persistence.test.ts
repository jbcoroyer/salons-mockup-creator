import { beforeEach, describe, expect, it } from 'vitest'
import { AUTOSAVE_MS } from '@/lib/persistence'
import {
  LOCAL_AUTOSAVE_KEY,
  buildProjectFile,
  parseProjectFile,
  projectFileToSnapshot,
  serializeProjectFile,
  writeLocalAutosave,
  readLocalAutosave,
  clearLocalAutosave,
} from '@/lib/projectFile'
import { createStudioStand } from '@/lib/standGeometry'
import { vivAsia2027 } from '@/presets'
import type { ProjectSnapshot } from '@/lib/projectTypes'

describe('bug6: autosave 600 ms', () => {
  it('debounce à 600 ms (plus 50 ms)', () => {
    expect(AUTOSAVE_MS).toBe(600)
  })
})

describe('étape 7: localStorage autosave miroir', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v))
        },
        removeItem: (k: string) => {
          store.delete(k)
        },
      },
    })
  })

  it('écrit et relit un snapshot structurel', async () => {
    clearLocalAutosave()
    const stand = createStudioStand({
      preset: vivAsia2027,
      widthCm: 600,
      depthCm: 300,
    })
    stand.furniture = [
      {
        id: 'f1',
        catalogId: 'chair-white',
        x: 10,
        z: 20,
        rotationY: 90,
        locked: false,
        hidden: false,
      },
    ]
    const snap: ProjectSnapshot = {
      id: 'ls-1',
      name: 'Autosave test',
      updatedAt: Date.now(),
      createdAt: Date.now(),
      selectedPresetId: vivAsia2027.id,
      areaM2: 18,
      openCorner: 'front-right',
      stand,
      assetIds: [],
      showGrid: false,
      showAxes: false,
      showUpperStructure: true,
      showBleedOverlay: false,
      cameraMode: 'orbit',
    }
    const file = await buildProjectFile(snap, {}, { includePreviews: false })
    writeLocalAutosave(file)
    expect(localStorage.getItem(LOCAL_AUTOSAVE_KEY)).toBeTruthy()
    const back = readLocalAutosave()
    expect(back).not.toBeNull()
    const restored = projectFileToSnapshot(back!)
    expect(restored.name).toBe('Autosave test')
    expect(restored.stand.furniture?.[0]?.catalogId).toBe('chair-white')
    const again = parseProjectFile(serializeProjectFile(back!))
    expect(again.project.stand.furniture).toHaveLength(1)
    clearLocalAutosave()
  })
})
