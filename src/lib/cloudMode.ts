import { getSupabaseClient } from '@/lib/supabaseClient'
import { readSupabaseEnv } from '@/lib/supabaseEnv'

/** Env VITE_SUPABASE_* présentes (pas forcément utilisables). */
export function isSupabaseConfigured(): boolean {
  return readSupabaseEnv() != null
}

/**
 * Session auth Supabase active.
 * Sans login → pas de cloud (RLS / owner_id casseraient les writes).
 */
export async function hasSupabaseAuthSession(): Promise<boolean> {
  const client = getSupabaseClient()
  if (!client) return false
  try {
    const { data } = await client.auth.getSession()
    return Boolean(data.session?.access_token)
  } catch {
    return false
  }
}

/**
 * Active le backend cloud uniquement si env + session.
 * Au boot (pas de session) → false → IndexedDB seul.
 */
export async function shouldEnableSupabaseCloud(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  return hasSupabaseAuthSession()
}

/** Mode local forcé tant qu’il n’y a pas de session (décision sync au boot). */
export function isLocalOnlyBootMode(): boolean {
  // Session non disponible de façon synchrone au chargement module
  // → on reste local ; un futur login pourra basculer explicitement.
  return true
}
