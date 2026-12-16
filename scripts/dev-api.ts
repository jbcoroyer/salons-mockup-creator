/**
 * API locale `/api/storage` (PGlite) pour le proxy Vite.
 * Usage: npx tsx scripts/dev-api.ts
 */
import { createServer } from 'node:http'
import {
  handleStorageDelete,
  handleStorageGet,
  handleStoragePut,
} from '../server/handleStorage.ts'

const port = Number(process.env.API_PORT || 8787)

async function readBody(req: import('node:http').IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

createServer(async (req, res) => {
  try {
    const host = req.headers.host || `127.0.0.1:${port}`
    const url = new URL(req.url || '/', `http://${host}`)
    if (!url.pathname.startsWith('/api/storage')) {
      res.writeHead(404, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: 'not found' }))
      return
    }

    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) {
      if (v == null) continue
      headers.set(k, Array.isArray(v) ? v.join(', ') : String(v))
    }

    let body: Buffer | undefined
    if (req.method === 'PUT' || req.method === 'POST' || req.method === 'PATCH') {
      body = await readBody(req)
    }

    const request = new Request(url, {
      method: req.method || 'GET',
      headers,
      body: body && body.length ? new Uint8Array(body) : undefined,
    })

    let response: Response
    if (req.method === 'GET') response = await handleStorageGet(request)
    else if (req.method === 'PUT') response = await handleStoragePut(request)
    else if (req.method === 'DELETE') response = await handleStorageDelete(request)
    else {
      res.writeHead(405, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: 'method not allowed' }))
      return
    }

    const outHeaders: Record<string, string> = {}
    response.headers.forEach((value, key) => {
      outHeaders[key] = value
    })
    res.writeHead(response.status, outHeaders)
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (err) {
    console.error('[dev-api]', err)
    res.writeHead(500, { 'content-type': 'application/json' })
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'dev-api failed',
      }),
    )
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`[dev-api] http://127.0.0.1:${port}/api/storage`)
})
