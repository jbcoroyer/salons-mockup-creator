import type { StorageAdapter, StorageKey } from '@/lib/storage'

type JsonGetResponse = {
  key: string
  type: 'json'
  value: unknown
}

type BlobGetResponse = {
  key: string
  type: 'blob'
  mime: string
  base64: string
}

function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime || 'application/octet-stream' })
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

/**
 * Stockage cloud via `/api/storage` (Postgres apps-database en prod, PGlite en local).
 */
export class CloudApiStorageAdapter implements StorageAdapter {
  readonly kind = 'cloud-api' as const

  constructor(private readonly baseUrl = '/api/storage') {}

  static async ping(baseUrl = '/api/storage'): Promise<boolean> {
    try {
      const res = await fetch(`${baseUrl}?health=1`, {
        method: 'GET',
        cache: 'no-store',
      })
      if (!res.ok) return false
      const data = (await res.json()) as { ok?: boolean }
      return data.ok === true
    } catch {
      return false
    }
  }

  async get<T>(key: StorageKey): Promise<T | undefined> {
    const res = await fetch(
      `${this.baseUrl}?key=${encodeURIComponent(key)}`,
      { method: 'GET', cache: 'no-store' },
    )
    if (res.status === 404) return undefined
    if (!res.ok) {
      throw new Error(`cloud get ${res.status}`)
    }
    const data = (await res.json()) as JsonGetResponse | BlobGetResponse
    if (data.type === 'blob') {
      return base64ToBlob(data.base64, data.mime) as T
    }
    return data.value as T
  }

  async set<T>(key: StorageKey, value: T): Promise<void> {
    if (value instanceof Blob) {
      const base64 = await blobToBase64(value)
      const res = await fetch(this.baseUrl, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          key,
          type: 'blob',
          mime: value.type || 'application/octet-stream',
          base64,
        }),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(err?.error || `cloud set blob ${res.status}`)
      }
      return
    }

    const res = await fetch(this.baseUrl, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key, type: 'json', value }),
    })
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string } | null
      throw new Error(err?.error || `cloud set json ${res.status}`)
    }
  }

  async delete(key: StorageKey): Promise<void> {
    const res = await fetch(
      `${this.baseUrl}?key=${encodeURIComponent(key)}`,
      { method: 'DELETE' },
    )
    if (!res.ok && res.status !== 404) {
      throw new Error(`cloud delete ${res.status}`)
    }
  }

  async list(prefix?: string): Promise<StorageKey[]> {
    const q =
      prefix === undefined
        ? 'list='
        : `list=${encodeURIComponent(prefix)}`
    const res = await fetch(`${this.baseUrl}?${q}`, {
      method: 'GET',
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`cloud list ${res.status}`)
    const data = (await res.json()) as { keys: string[] }
    return data.keys ?? []
  }

  async clear(): Promise<void> {
    const res = await fetch(`${this.baseUrl}?all=1`, { method: 'DELETE' })
    if (!res.ok) throw new Error(`cloud clear ${res.status}`)
  }
}
