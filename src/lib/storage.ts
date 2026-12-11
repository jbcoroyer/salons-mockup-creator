/**
 * Accès fichiers / stockage isolé derrière une interface.
 * Web : IndexedDB (à implémenter étape 7).
 * Desktop Tauri : système de fichiers (phase 2).
 */

export type StorageKey = string

export interface StorageAdapter {
  get<T>(key: StorageKey): Promise<T | undefined>
  set<T>(key: StorageKey, value: T): Promise<void>
  delete(key: StorageKey): Promise<void>
  list(prefix?: string): Promise<StorageKey[]>
  clear(): Promise<void>
}

/** Stub mémoire — remplacé plus tard par IndexedDB / Tauri. */
export class MemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<StorageKey, unknown>()

  async get<T>(key: StorageKey): Promise<T | undefined> {
    if (!this.store.has(key)) return undefined
    return this.store.get(key) as T
  }

  async set<T>(key: StorageKey, value: T): Promise<void> {
    this.store.set(key, value)
  }

  async delete(key: StorageKey): Promise<void> {
    this.store.delete(key)
  }

  async list(prefix?: string): Promise<StorageKey[]> {
    const keys = [...this.store.keys()]
    if (!prefix) return keys
    return keys.filter((k) => k.startsWith(prefix))
  }

  async clear(): Promise<void> {
    this.store.clear()
  }
}

export const storage: StorageAdapter = new MemoryStorageAdapter()
