import {
  handleStorageDelete,
  handleStorageGet,
  handleStoragePut,
} from '../server/handleStorage.ts'

const errorHeaders = { 'cache-control': 'private, no-store' }

export async function GET(request: Request): Promise<Response> {
  try {
    return await handleStorageGet(request)
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'storage get failed' },
      { status: 500, headers: errorHeaders },
    )
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    return await handleStoragePut(request)
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'storage put failed' },
      { status: 500, headers: errorHeaders },
    )
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    return await handleStorageDelete(request)
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'storage delete failed' },
      { status: 500, headers: errorHeaders },
    )
  }
}
