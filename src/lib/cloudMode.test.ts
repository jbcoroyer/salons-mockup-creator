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

  it('createStorageAdapters enablePostgresApi → hybrid IndexedDB+API', () => {
    const a = createStorageAdapters({ enablePostgresApi: true })
    expect(a.cloudStorage?.kind).toBe('cloud-api')
    expect(a.storage.kind).toBe('hybrid')
  })

  it('isLocalOnlyStorage tant que probe cloud non OK', () => {
    expect(isLocalOnlyStorage()).toBe(true)
  })
})
