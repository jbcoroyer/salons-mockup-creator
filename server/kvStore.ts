import { sql } from './db.ts'

export type KvRow = {
  key: string
  kind: 'json' | 'blob'
  value_json: unknown
  value_bytes: Buffer | Uint8Array | null
  mime: string | null
}

/** Limites serveur — blobs, JSON et listings. */
export const MAX_BLOB_BYTES = 3_500_000
export const MAX_JSON_BYTES = 1_500_000
export const MAX_LIST_KEYS = 2_000
export const MAX_KEY_LEN = 200

export async function kvGet(key: string): Promise<KvRow | null> {
  const rows = await sql<KvRow>(
    'select key, kind, value_json, value_bytes, mime from kv_store where key = $1',
    [key],
  )
  return rows[0] ?? null
}

export async function kvSetJson(key: string, value: unknown): Promise<void> {
  const encoded = JSON.stringify(value)
  if (encoded.length > MAX_JSON_BYTES) {
    throw new Error(`JSON trop volumineux (${encoded.length} > ${MAX_JSON_BYTES})`)
  }
  await sql(
    `insert into kv_store (key, kind, value_json, value_bytes, mime, updated_at)
     values ($1, 'json', $2::jsonb, null, null, now())
     on conflict (key) do update set
       kind = excluded.kind,
       value_json = excluded.value_json,
       value_bytes = null,
       mime = null,
       updated_at = now()`,
    [key, encoded],
  )
}

export async function kvSetBlob(
  key: string,
  bytes: Uint8Array,
  mime: string,
): Promise<void> {
  if (bytes.byteLength > MAX_BLOB_BYTES) {
    throw new Error(`Blob trop volumineux (${bytes.byteLength} > ${MAX_BLOB_BYTES})`)
  }
  await sql(
    `insert into kv_store (key, kind, value_json, value_bytes, mime, updated_at)
     values ($1, 'blob', null, $2, $3, now())
     on conflict (key) do update set
       kind = excluded.kind,
       value_json = null,
       value_bytes = excluded.value_bytes,
       mime = excluded.mime,
       updated_at = now()`,
    [key, Buffer.from(bytes), mime],
  )
}

export async function kvDelete(key: string): Promise<void> {
  await sql('delete from kv_store where key = $1', [key])
}

export async function kvList(
  prefix?: string,
  limit = MAX_LIST_KEYS,
): Promise<string[]> {
  const capped = Math.min(Math.max(1, limit), MAX_LIST_KEYS)
  if (!prefix) {
    const rows = await sql<{ key: string }>(
      'select key from kv_store order by key limit $1',
      [capped],
    )
    return rows.map((r) => r.key)
  }
  const rows = await sql<{ key: string }>(
    'select key from kv_store where key like $1 order by key limit $2',
    [`${prefix}%`, capped],
  )
  return rows.map((r) => r.key)
}

/** Efface uniquement les clés sous un préfixe (ex. espace d’un viewer). */
export async function kvClearPrefix(prefix: string): Promise<number> {
  if (!prefix) throw new Error('prefix required')
  const rows = await sql<{ count: string }>(
    `with deleted as (
       delete from kv_store where key like $1 returning 1
     )
     select count(*)::text as count from deleted`,
    [`${prefix}%`],
  )
  return Number(rows[0]?.count ?? 0)
}
