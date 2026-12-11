import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/projectRepository', () => ({
  projectRepository: {
    deleteAsset: vi.fn(async () => undefined),
    saveAsset: vi.fn(async () => undefined),
    loadAsset: vi.fn(async () => null),
    loadAssetOriginal: vi.fn(async () => null),
  },
}))

/**
 * bug5: removeAsset ne doit pas révoquer le blob immédiatement
 * (sinon undo restaure une URL morte).
 */
describe('bug5: removeAsset différé', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('ne révoque pas displayUrl tout de suite ; GC plus tard', async () => {
    const { useEditorStore } = await import('@/store/editorStore')
    const revoke = vi.spyOn(URL, 'revokeObjectURL')

    const asset = {
      id: 'asset-test-1',
      name: 't.jpg',
      mime: 'image/jpeg',
      sourceKey: 't.jpg|1|1',
      originalWidth: 100,
      originalHeight: 100,
      displayUrl: 'blob:http://localhost/fake-1',
      displayWidth: 100,
      displayHeight: 100,
      createdAt: Date.now(),
    }

    useEditorStore.setState((s) => {
      s.assets = { [asset.id]: asset }
    })

    useEditorStore.getState().removeAsset(asset.id)
    expect(useEditorStore.getState().assets[asset.id]).toBeUndefined()
    expect(revoke).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(60_000)
    expect(revoke).toHaveBeenCalledWith('blob:http://localhost/fake-1')
    revoke.mockRestore()
  })
})
