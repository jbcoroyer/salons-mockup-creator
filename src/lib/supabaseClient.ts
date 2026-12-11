import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readSupabaseEnv } from '@/lib/supabaseEnv'

let client: SupabaseClient | null = null

/** Client Supabase unique (anon). Null si env absentes. */
export function getSupabaseClient(): SupabaseClient | null {
  if (client) return client
  const env = readSupabaseEnv()
  if (!env) return null
  client = createClient(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}

export const STAND_ASSETS_BUCKET = 'stand-assets'
