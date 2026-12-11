import { describe, expect, it } from 'vitest'
import { AUTOSAVE_MS } from '@/lib/persistence'

describe('bug6: autosave 600 ms', () => {
  it('debounce à 600 ms (plus 50 ms)', () => {
    expect(AUTOSAVE_MS).toBe(600)
  })
})
