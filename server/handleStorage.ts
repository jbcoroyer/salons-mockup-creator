import {
  kvClear,
  kvDelete,
  kvGet,
  kvList,
  kvSetBlob,
  kvSetJson,
  MAX_BLOB_BYTES,
} from './kvStore.ts'

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: jsonHeaders })
}

function error(message: string, status: number): Response {
  return json({ error: message }, status)
}

export async function handleStorageGet(request: Request): Promise<Response> {
  const url = new URL(request.url)
  if (url.searchParams.get('health') === '1') {
    try {
      await kvList('__health__')
      return json({ ok: true, storage: 'postgres' })
    } catch (err) {
      return error(err instanceof Error ? err.message : 'health failed', 503)
    }
  }

  const listPrefix = url.searchParams.get('list')
  if (listPrefix !== null) {
    const keys = await kvList(listPrefix === '' ? undefined : listPrefix)
    return json({ keys })
  }

  const key = url.searchParams.get('key')
  if (!key) return error('missing key', 400)

  const row = await kvGet(key)
  if (!row) return new Response(null, { status: 404 })

  if (row.kind === 'json') {
    return json({ key, type: 'json', value: row.value_json })
  }

  const bytes = row.value_bytes
  if (!bytes) return error('blob empty', 500)
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes)
  return json({
    key,
    type: 'blob',
    mime: row.mime ?? 'application/octet-stream',
    base64: buf.toString('base64'),
  })
}

export async function handleStoragePut(request: Request): Promise<Response> {
  let body: {
    key?: string
    type?: 'json' | 'blob'
    value?: unknown
    mime?: string
    base64?: string
  }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return error('invalid json', 400)
  }

  const key = body.key?.trim()
  if (!key) return error('missing key', 400)

  if (body.type === 'blob') {
    if (!body.base64) return error('missing base64', 400)
    let bytes: Buffer
    try {
      bytes = Buffer.from(body.base64, 'base64')
    } catch {
      return error('invalid base64', 400)
    }
    if (bytes.byteLength > MAX_BLOB_BYTES) {
      return error(`blob too large (max ${MAX_BLOB_BYTES})`, 413)
    }
    await kvSetBlob(key, bytes, body.mime?.trim() || 'application/octet-stream')
    return json({ ok: true, key, bytes: bytes.byteLength })
  }

  if (body.type === 'json' || body.value !== undefined) {
    await kvSetJson(key, body.value)
    return json({ ok: true, key })
  }

  return error('missing type/value', 400)
}

export async function handleStorageDelete(request: Request): Promise<Response> {
  const url = new URL(request.url)
  if (url.searchParams.get('all') === '1') {
    await kvClear()
    return json({ ok: true, cleared: true })
  }
  const key = url.searchParams.get('key')
  if (!key) return error('missing key', 400)
  await kvDelete(key)
  return json({ ok: true, key })
}
