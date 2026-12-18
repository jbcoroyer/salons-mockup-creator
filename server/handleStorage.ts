import {
  requireIdentity,
  type VerifiedIdentity,
} from '../cursor/identity.ts'
import {
  kvClearPrefix,
  kvDelete,
  kvGet,
  kvList,
  kvSetBlob,
  kvSetJson,
  MAX_BLOB_BYTES,
  MAX_JSON_BYTES,
  MAX_KEY_LEN,
  MAX_LIST_KEYS,
} from './kvStore.ts'

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'private, no-store',
}

const CLIENT_KEY_RE = /^[a-zA-Z0-9][a-zA-Z0-9:._/-]{0,198}$/

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: jsonHeaders })
}

function error(message: string, status: number): Response {
  return json({ error: message }, status)
}

async function requireViewer(
  request: Request,
): Promise<VerifiedIdentity | Response> {
  return requireIdentity(request)
}

/** Préfixe opaque par viewer + stage (preview ≠ production). */
function ownerPrefix(identity: VerifiedIdentity): string {
  const safeSub = Buffer.from(identity.sub, 'utf8').toString('base64url')
  return `o/${safeSub}/${identity.stage}/`
}

function parseClientKey(raw: string | null | undefined): string | Response {
  const key = raw?.trim() ?? ''
  if (!key) return error('missing key', 400)
  if (key.length > MAX_KEY_LEN) return error('key too long', 400)
  if (!CLIENT_KEY_RE.test(key)) return error('invalid key', 400)
  return key
}

function scopedKey(identity: VerifiedIdentity, clientKey: string): string {
  return `${ownerPrefix(identity)}${clientKey}`
}

function stripOwnerPrefix(identity: VerifiedIdentity, fullKey: string): string | null {
  const prefix = ownerPrefix(identity)
  if (!fullKey.startsWith(prefix)) return null
  return fullKey.slice(prefix.length)
}

export async function handleStorageGet(request: Request): Promise<Response> {
  const identity = await requireViewer(request)
  if (identity instanceof Response) return identity

  const url = new URL(request.url)
  if (url.searchParams.get('health') === '1') {
    try {
      await kvList(ownerPrefix(identity), 1)
      return json({ ok: true, storage: 'postgres' })
    } catch (err) {
      return error(err instanceof Error ? err.message : 'health failed', 503)
    }
  }

  const listPrefix = url.searchParams.get('list')
  if (listPrefix !== null) {
    const clientPrefix = listPrefix === '' ? '' : listPrefix
    if (clientPrefix !== '') {
      const parsed = parseClientKey(clientPrefix)
      if (parsed instanceof Response) return parsed
    }
    const fullPrefix = `${ownerPrefix(identity)}${clientPrefix}`
    const fullKeys = await kvList(fullPrefix, MAX_LIST_KEYS)
    const keys = fullKeys
      .map((k) => stripOwnerPrefix(identity, k))
      .filter((k): k is string => k !== null)
    return json({ keys })
  }

  const parsed = parseClientKey(url.searchParams.get('key'))
  if (parsed instanceof Response) return parsed

  const row = await kvGet(scopedKey(identity, parsed))
  if (!row) return new Response(null, { status: 404, headers: jsonHeaders })

  if (row.kind === 'json') {
    return json({ key: parsed, type: 'json', value: row.value_json })
  }

  const bytes = row.value_bytes
  if (!bytes) return error('blob empty', 500)
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes)
  return json({
    key: parsed,
    type: 'blob',
    mime: row.mime ?? 'application/octet-stream',
    base64: buf.toString('base64'),
  })
}

export async function handleStoragePut(request: Request): Promise<Response> {
  const identity = await requireViewer(request)
  if (identity instanceof Response) return identity

  const contentLength = request.headers.get('content-length')
  if (contentLength) {
    const n = Number(contentLength)
    if (Number.isFinite(n) && n > MAX_BLOB_BYTES + 64_000) {
      return error('body too large', 413)
    }
  }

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

  const parsed = parseClientKey(body.key)
  if (parsed instanceof Response) return parsed
  const key = scopedKey(identity, parsed)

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
    return json({ ok: true, key: parsed, bytes: bytes.byteLength })
  }

  if (body.type === 'json' || body.value !== undefined) {
    let encoded: string
    try {
      encoded = JSON.stringify(body.value)
    } catch {
      return error('value not serializable', 400)
    }
    if (encoded.length > MAX_JSON_BYTES) {
      return error(`json too large (max ${MAX_JSON_BYTES})`, 413)
    }
    await kvSetJson(key, body.value)
    return json({ ok: true, key: parsed })
  }

  return error('missing type/value', 400)
}

export async function handleStorageDelete(request: Request): Promise<Response> {
  const identity = await requireViewer(request)
  if (identity instanceof Response) return identity

  const url = new URL(request.url)
  if (url.searchParams.get('all') === '1') {
    // Efface uniquement l’espace du viewer (jamais toute la table).
    const cleared = await kvClearPrefix(ownerPrefix(identity))
    return json({ ok: true, cleared: true, count: cleared })
  }

  const parsed = parseClientKey(url.searchParams.get('key'))
  if (parsed instanceof Response) return parsed
  await kvDelete(scopedKey(identity, parsed))
  return json({ ok: true, key: parsed })
}
