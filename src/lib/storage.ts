/**
 * Accès stockage isolé derrière une interface.
 * Local : IndexedDB (idb-keyval) — cache / offline.
 * Cloud : Supabase (tables projects/assets + bucket stand-assets).
 */

import { createStore, del, get, keys, set, clear, type UseStore } from 'idb-keyval'
import { CloudApiStorageAdapter } from '@/lib/cloudApiStorage'
import type { ProjectMeta, ProjectSnapshot, StoredAssetMeta } from '@/lib/projectTypes'
import { STORAGE_KEYS } from '@/lib/projectTypes'
import { getSupabaseClient, STAND_ASSETS_BUCKET } from '@/lib/supabaseClient'
import { readSupabaseEnv, type SupabaseEnv } from '@/lib/supabaseEnv'

export type StorageKey = string
export type { SupabaseEnv }
export { readSupabaseEnv }

export interface StorageAdapter {
  readonly kind: 'memory' | 'indexeddb' | 'supabase' | 'hybrid' | 'cloud-api'
  get<T>(key: StorageKey): Promise<T | undefined>
  set<T>(key: StorageKey, value: T): Promise<void>
  delete(key: StorageKey): Promise<void>
  list(prefix?: string): Promise<StorageKey[]>
  clear(): Promise<void>
}

/** Stub mémoire — tests / fallback. */
export class MemoryStorageAdapter implements StorageAdapter {
  readonly kind = 'memory' as const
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
    const all = [...this.store.keys()]
    if (!prefix) return all
    return all.filter((k) => k.startsWith(prefix))
  }

  async clear(): Promise<void> {
    this.store.clear()
  }
}

/** IndexedDB via idb-keyval — cache navigateur / offline. */
export class IndexedDbStorageAdapter implements StorageAdapter {
  readonly kind = 'indexeddb' as const
  private readonly db: UseStore

  constructor(dbName = 'salons-mockup-creator', storeName = 'kv') {
    this.db = createStore(dbName, storeName)
  }

  async get<T>(key: StorageKey): Promise<T | undefined> {
    return get<T>(key, this.db)
  }

  async set<T>(key: StorageKey, value: T): Promise<void> {
    await set(key, value, this.db)
  }

  async delete(key: StorageKey): Promise<void> {
    await del(key, this.db)
  }

  async list(prefix?: string): Promise<StorageKey[]> {
    const all = (await keys(this.db)) as StorageKey[]
    if (!prefix) return all.map(String)
    return all.map(String).filter((k) => k.startsWith(prefix))
  }

  async clear(): Promise<void> {
    await clear(this.db)
  }
}

function parseProjectKey(key: string): { id: string; kind: 'meta' | 'data' } | null {
  const m = /^project:([^:]+):(meta|data)$/.exec(key)
  if (!m) return null
  return { id: m[1]!, kind: m[2] as 'meta' | 'data' }
}

function parseAssetKey(key: string): { id: string; kind: 'meta' | 'preview' } | null {
  const m = /^asset:([^:]+):(meta|preview)$/.exec(key)
  if (!m) return null
  return { id: m[1]!, kind: m[2] as 'meta' | 'preview' }
}

/**
 * Adapter Supabase : projets (jsonb) + assets (table + Storage bucket).
 * Les clés KV métier sont mappées sur le schéma provisionné.
 */
/** Assets déjà poussés vers Storage (évite re-upload à chaque autosave). */
const uploadedAssetIds = new Set<string>()

export class SupabaseStorageAdapter implements StorageAdapter {
  readonly kind = 'supabase' as const

  constructor(private readonly env: SupabaseEnv) {
    void this.env
  }

  private client() {
    const c = getSupabaseClient()
    if (!c) throw new Error('Client Supabase indisponible (VITE_SUPABASE_*)')
    return c
  }

  async get<T>(key: StorageKey): Promise<T | undefined> {
    const sb = this.client()

    if (key === STORAGE_KEYS.projectIndex) {
      const { data, error } = await sb.from('projects').select('id')
      if (error) throw error
      return (data?.map((r) => r.id as string) ?? []) as T
    }

    if (key === STORAGE_KEYS.activeProjectId) {
      // Préférence locale uniquement — pas de colonne cloud.
      return undefined
    }

    const pk = parseProjectKey(key)
    if (pk) {
      const { data, error } = await sb
        .from('projects')
        .select('id, name, data, created_at, updated_at')
        .eq('id', pk.id)
        .maybeSingle()
      if (error) throw error
      if (!data) return undefined
      if (pk.kind === 'data') {
        const snap = (data.data ?? {}) as ProjectSnapshot
        return {
          ...snap,
          id: data.id,
          name: data.name ?? snap.name,
          createdAt: Date.parse(data.created_at) || snap.createdAt,
          updatedAt: Date.parse(data.updated_at) || snap.updatedAt,
        } as T
      }
      const snap = (data.data ?? {}) as ProjectSnapshot
      const meta: ProjectMeta = {
        id: data.id,
        name: data.name,
        createdAt: Date.parse(data.created_at) || snap.createdAt || Date.now(),
        updatedAt: Date.parse(data.updated_at) || snap.updatedAt || Date.now(),
        presetId: snap.selectedPresetId ?? '',
        areaM2: snap.areaM2 ?? 0,
      }
      return meta as T
    }

    const ak = parseAssetKey(key)
    if (ak) {
      const { data, error } = await sb
        .from('assets')
        .select('*')
        .eq('id', ak.id)
        .maybeSingle()
      if (error) throw error
      if (!data) return undefined

      if (ak.kind === 'meta') {
        const meta: StoredAssetMeta = {
          id: data.id,
          name: data.name,
          mime: data.mime,
          sourceKey: `cloud:${data.id}`,
          originalWidth: data.original_width_px ?? data.width_px ?? 0,
          originalHeight: data.original_height_px ?? data.height_px ?? 0,
          displayWidth: data.width_px ?? 0,
          displayHeight: data.height_px ?? 0,
          createdAt: Date.parse(data.created_at) || Date.now(),
          previewMime: data.mime?.startsWith('image/') ? data.mime : 'image/jpeg',
        }
        return meta as T
      }

      const path = data.storage_path as string
      const { data: file, error: dlErr } = await sb.storage
        .from(STAND_ASSETS_BUCKET)
        .download(path)
      if (dlErr) throw dlErr
      return file as T
    }

    return undefined
  }

  async set<T>(key: StorageKey, value: T): Promise<void> {
    const sb = this.client()

    if (key === STORAGE_KEYS.projectIndex) {
      // Dérivé de la table projects — rien à écrire.
      return
    }
    if (key === STORAGE_KEYS.activeProjectId) {
      return
    }

    const pk = parseProjectKey(key)
    if (pk) {
      if (pk.kind === 'meta') {
        const meta = value as ProjectMeta
        const { error } = await sb.from('projects').upsert({
          id: meta.id,
          name: meta.name,
          updated_at: new Date(meta.updatedAt).toISOString(),
          created_at: new Date(meta.createdAt).toISOString(),
        })
        if (error) throw error
        return
      }
      const snap = value as ProjectSnapshot
      const { error } = await sb.from('projects').upsert({
        id: snap.id,
        name: snap.name,
        data: snap,
        updated_at: new Date(snap.updatedAt).toISOString(),
        created_at: new Date(snap.createdAt).toISOString(),
      })
      if (error) throw error
      return
    }

    const ak = parseAssetKey(key)
    if (ak) {
      const activeId = await this.resolveActiveProjectId()

      if (ak.kind === 'meta') {
        const meta = value as StoredAssetMeta
        const { data: existing } = await sb
          .from('assets')
          .select('storage_path, project_id')
          .eq('id', meta.id)
          .maybeSingle()
        const path =
          existing?.storage_path ??
          `${existing?.project_id ?? activeId ?? 'orphan'}/${meta.id}.jpg`
        const { error } = await sb.from('assets').upsert({
          id: meta.id,
          project_id: existing?.project_id ?? activeId ?? null,
          name: meta.name,
          mime: meta.mime,
          width_px: meta.displayWidth,
          height_px: meta.displayHeight,
          original_width_px: meta.originalWidth,
          original_height_px: meta.originalHeight,
          storage_path: path,
        })
        if (error) throw error
        return
      }

      // Preview blob — upload Storage une seule fois par asset id
      const blob = value as Blob
      if (uploadedAssetIds.has(ak.id)) return

      const { data: existing } = await sb
        .from('assets')
        .select('storage_path, project_id, name, mime, width_px, height_px, original_width_px, original_height_px')
        .eq('id', ak.id)
        .maybeSingle()

      // Déjà en Storage → ne re-upload pas à chaque autosave
      if (existing?.storage_path) {
        uploadedAssetIds.add(ak.id)
        return
      }

      const projectId = existing?.project_id ?? activeId ?? 'orphan'
      const path = `${projectId}/${ak.id}.jpg`

      const { error: upErr } = await sb.storage
        .from(STAND_ASSETS_BUCKET)
        .upload(path, blob, {
          upsert: false,
          contentType: blob.type || 'image/jpeg',
        })
      if (upErr) throw upErr

      const { error } = await sb.from('assets').upsert({
        id: ak.id,
        project_id: projectId === 'orphan' ? null : projectId,
        name: existing?.name ?? ak.id,
        mime: existing?.mime ?? blob.type ?? 'image/jpeg',
        storage_path: path,
        width_px: existing?.width_px ?? null,
        height_px: existing?.height_px ?? null,
        original_width_px: existing?.original_width_px ?? null,
        original_height_px: existing?.original_height_px ?? null,
      })
      if (error) throw error
      uploadedAssetIds.add(ak.id)
      return
    }
  }

  async delete(key: StorageKey): Promise<void> {
    const sb = this.client()
    const pk = parseProjectKey(key)
    if (pk) {
      // Cascade assets via FK si ON DELETE — sinon on nettoie Storage best-effort
      const { data: assets } = await sb
        .from('assets')
        .select('id, storage_path')
        .eq('project_id', pk.id)
      for (const a of assets ?? []) {
        if (a.storage_path) {
          await sb.storage.from(STAND_ASSETS_BUCKET).remove([a.storage_path])
        }
      }
      const { error } = await sb.from('projects').delete().eq('id', pk.id)
      if (error) throw error
      return
    }
    const ak = parseAssetKey(key)
    if (ak) {
      const { data } = await sb
        .from('assets')
        .select('storage_path')
        .eq('id', ak.id)
        .maybeSingle()
      if (data?.storage_path) {
        await sb.storage.from(STAND_ASSETS_BUCKET).remove([data.storage_path])
      }
      if (ak.kind === 'meta' || ak.kind === 'preview') {
        await sb.from('assets').delete().eq('id', ak.id)
      }
    }
  }

  async list(prefix?: string): Promise<StorageKey[]> {
    const sb = this.client()
    if (!prefix || prefix.startsWith('project:')) {
      const { data, error } = await sb.from('projects').select('id')
      if (error) throw error
      const out: string[] = [STORAGE_KEYS.projectIndex]
      for (const row of data ?? []) {
        out.push(STORAGE_KEYS.projectMeta(row.id))
        out.push(STORAGE_KEYS.projectData(row.id))
      }
      return prefix ? out.filter((k) => k.startsWith(prefix)) : out
    }
    if (prefix.startsWith('asset:')) {
      const { data, error } = await sb.from('assets').select('id')
      if (error) throw error
      const out: string[] = []
      for (const row of data ?? []) {
        out.push(STORAGE_KEYS.assetMeta(row.id))
        out.push(STORAGE_KEYS.assetPreview(row.id))
      }
      return out.filter((k) => k.startsWith(prefix))
    }
    return []
  }

  async clear(): Promise<void> {
    // Trop dangereux en cloud — no-op volontaire.
  }

  /** Lit l’id actif depuis IndexedDB si disponible (évite dépendance circulaire). */
  private async resolveActiveProjectId(): Promise<string | null> {
    try {
      const local = new IndexedDbStorageAdapter()
      return (await local.get<string>(STORAGE_KEYS.activeProjectId)) ?? null
    } catch {
      return null
    }
  }
}

/**
 * Hybrid : écrit IndexedDB d’abord (offline), puis sync Supabase.
 * Lecture : cache local, sinon cloud puis re-cache.
 */
export class HybridStorageAdapter implements StorageAdapter {
  readonly kind = 'hybrid' as const

  constructor(
    private readonly local: IndexedDbStorageAdapter,
    private readonly cloud: StorageAdapter,
  ) {}

  async get<T>(key: StorageKey): Promise<T | undefined> {
    const cached = await this.local.get<T>(key)
    if (cached !== undefined) return cached
    try {
      const remote = await this.cloud.get<T>(key)
      if (remote !== undefined) await this.local.set(key, remote)
      return remote
    } catch {
      return undefined
    }
  }

  async set<T>(key: StorageKey, value: T): Promise<void> {
    await this.local.set(key, value)
    try {
      await this.cloud.set(key, value)
    } catch (err) {
      console.warn('[storage] sync cloud différé', key, err)
    }
  }

  async delete(key: StorageKey): Promise<void> {
    await this.local.delete(key)
    try {
      await this.cloud.delete(key)
    } catch (err) {
      console.warn('[storage] delete cloud', key, err)
    }
  }

  async list(prefix?: string): Promise<StorageKey[]> {
    const localKeys = await this.local.list(prefix)
    try {
      const remoteKeys = await this.cloud.list(prefix)
      return [...new Set([...localKeys, ...remoteKeys])]
    } catch {
      return localKeys
    }
  }

  async clear(): Promise<void> {
    await this.local.clear()
  }
}

export function createStorageAdapters(options?: {
  /** true seulement avec session auth (évite RLS sans login). */
  enableCloud?: boolean
  /** Prefer Postgres `/api/storage` (apps-database) over IndexedDB-only. */
  enablePostgresApi?: boolean
}): {
  storage: StorageAdapter
  cloudStorage: StorageAdapter | null
  localStorage: IndexedDbStorageAdapter
} {
  const localStorage = new IndexedDbStorageAdapter()
  if (options?.enablePostgresApi) {
    const cloud = new CloudApiStorageAdapter()
    return {
      storage: new HybridStorageAdapter(localStorage, cloud),
      cloudStorage: cloud,
      localStorage,
    }
  }
  const env = readSupabaseEnv()
  // Point 8 : sans session auth → IndexedDB seul, même si VITE_SUPABASE_* sont set
  if (env && options?.enableCloud) {
    const cloud = new SupabaseStorageAdapter(env)
    return {
      storage: new HybridStorageAdapter(localStorage, cloud),
      cloudStorage: cloud,
      localStorage,
    }
  }
  return { storage: localStorage, cloudStorage: null, localStorage }
}

const adapters = createStorageAdapters({ enablePostgresApi: true })

/** Backend actif : IndexedDB + sync `/api/storage` (Postgres) dès que l’API répond. */
export const storage: StorageAdapter = adapters.storage

/** Cloud API (Postgres) — toujours construit ; ping pour savoir s’il est joignable. */
export const cloudStorage: StorageAdapter | null = adapters.cloudStorage

/** Cache IndexedDB seul. */
export const localKv: IndexedDbStorageAdapter = adapters.localStorage

let postgresApiReachable = false

/** Sonde `/api/storage?health=1` — à appeler au boot (hydrate). */
export async function probeCloudStorage(): Promise<boolean> {
  postgresApiReachable = await CloudApiStorageAdapter.ping()
  return postgresApiReachable
}

/** true = pas de sync cloud (badge « Local uniquement »). */
export function isLocalOnlyStorage(): boolean {
  return !postgresApiReachable
}
