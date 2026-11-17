/**
 * Last signed-in user, cached so the app can open fully offline (airplane mode)
 * even when the Supabase access token has expired and cannot be refreshed yet.
 */
export interface CachedUser {
  id: string
  email: string
}

const KEY = 'dompetku:user'

export function getCachedUser(): CachedUser | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as CachedUser) : null
  } catch {
    return null
  }
}

export function setCachedUser(u: CachedUser | null): void {
  try {
    if (u) localStorage.setItem(KEY, JSON.stringify(u))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage unavailable */
  }
}

let currentUserId: string | null = getCachedUser()?.id ?? null
export function setCurrentUserId(id: string | null): void {
  currentUserId = id
}
export function requireUserId(): string {
  if (!currentUserId) throw new Error('Belum login')
  return currentUserId
}
