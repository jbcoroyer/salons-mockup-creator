import { describe, expect, it } from 'vitest'
import { isLocalOnlyBootMode } from '@/lib/cloudMode'
import { createStorageAdapters, isLocalOnlyStorage } from '@/lib/storage'

describe('bug8: Supabase off sans auth', () => {
  it('boot local-only (pas de hybrid sans session)', () => {
    expect(isLocalOnlyBootMode()).toBe(true)
  })

  it('createStorageAdapters sans enableCloud → IndexedDB seul', () => {
    const a = createStorageAdapters({ enableCloud: false })
    expect(a.cloudStorage).toBeNull()
    expect(a.storage.kind).toBe('indexeddb')
  })

  it('export runtime isLocalOnlyStorage', () => {
    expect(isLocalOnlyStorage()).toBe(true)
  })
})
