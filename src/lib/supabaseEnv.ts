export type SupabaseEnv = {
  url: string
  anonKey: string
}

/** Lit la config cloud sans hardcoder de secrets. */
export function readSupabaseEnv(): SupabaseEnv | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (!url?.trim() || !anonKey?.trim()) return null
  return { url: url.trim(), anonKey: anonKey.trim() }
}
