import { sql } from './db.ts'

export type KvRow = {
  key: string
  kind: 'json' | 'blob'
  value_json: unknown
  value_bytes: Buffer | Uint8Array | null
  mime: string | null
}

const MAX_BLOB_BYTES = 3_500_000

export async function kvGet(key: string): Promise<KvRow | null> {
  const rows = await sql<KvRow>(
    'select key, kind, value_json, value_bytes, mime from kv_store where key = $1',
    [key],
  )
  return rows[0] ?? null
}

export async function kvSetJson(key: string, value: unknown): Promise<void> {
  await sql(
    `insert into kv_store (key, kind, value_json, value_bytes, mime, updated_at)
     values ($1, 'json', $2::jsonb, null, null, now())
     on conflict (key) do update set
       kind = excluded.kind,
       value_json = excluded.value_json,
       value_bytes = null,
       mime = null,
       updated_at = now()`,
    [key, JSON.stringify(value)],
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

export async function kvList(prefix?: string): Promise<string[]> {
  if (!prefix) {
    const rows = await sql<{ key: string }>('select key from kv_store order by key')
    return rows.map((r) => r.key)
  }
  const rows = await sql<{ key: string }>(
    'select key from kv_store where key like $1 order by key',
    [`${prefix}%`],
  )
  return rows.map((r) => r.key)
}

export async function kvClear(): Promise<void> {
  await sql('delete from kv_store')
}

export { MAX_BLOB_BYTES }
