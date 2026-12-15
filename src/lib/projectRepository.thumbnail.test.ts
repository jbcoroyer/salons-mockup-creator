import { beforeEach, describe, expect, it } from 'vitest'
import { ProjectRepository } from '@/lib/projectRepository'
import { MemoryStorageAdapter } from '@/lib/storage'
import { createStudioStand } from '@/lib/standGeometry'
import { vivAsia2027 } from '@/presets'
import type { ProjectSnapshot } from '@/lib/projectTypes'

function sampleSnap(id: string): ProjectSnapshot {
  const now = Date.now()
  return {
    id,
    name: 'Stand test',
    updatedAt: now,
    createdAt: now,
    selectedPresetId: vivAsia2027.id,
    areaM2: 18,
    openCorner: 'front-right',
    stand: createStudioStand({
      preset: vivAsia2027,
      widthCm: 600,
      depthCm: 300,
    }),
    assetIds: [],
    showGrid: false,
    showAxes: false,
    showUpperStructure: true,
    showBleedOverlay: false,
    cameraMode: 'aisle',
  }
}

describe('ProjectRepository thumbnails', () => {
  let repo: ProjectRepository

  beforeEach(() => {
    repo = new ProjectRepository(new MemoryStorageAdapter())
  })

  it('persiste et recharge une vignette', async () => {
    const snap = sampleSnap('p-thumb-1')
    const thumb = new Blob([new Uint8Array([1, 2, 3])], {
      type: 'image/jpeg',
    })
    await repo.saveProject(snap, {}, { thumbnail: thumb })
    const back = await repo.loadThumbnailBlob('p-thumb-1')
    expect(back).not.toBeNull()
    expect(back!.size).toBe(3)
    expect(back!.type).toBe('image/jpeg')

    const list = await repo.listProjects()
    expect(list).toHaveLength(1)
    expect(list[0]!.hasThumbnail).toBe(true)
    expect(list[0]!.thumbnailUrl).toMatch(/^blob:/)
  })

  it('supprime la vignette avec le projet', async () => {
    const snap = sampleSnap('p-thumb-2')
    await repo.saveProject(snap, {}, {
      thumbnail: new Blob(['x'], { type: 'image/jpeg' }),
    })
    await repo.deleteProject('p-thumb-2')
    expect(await repo.loadThumbnailBlob('p-thumb-2')).toBeNull()
    expect(await repo.listProjects()).toHaveLength(0)
  })
})
