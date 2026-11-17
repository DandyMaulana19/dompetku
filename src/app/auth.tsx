import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { clearLocalData, getMeta, setMeta } from '../lib/db'
import { getCachedUser, setCachedUser, setCurrentUserId, type CachedUser } from '../lib/session'
import { supabase } from '../lib/supabase'

interface AuthCtx {
  user: CachedUser | null
  ready: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

/** If a different account signs in on this device, drop the previous account's local data. */
async function adoptUser(u: CachedUser) {
  const owner = await getMeta('owner')
  if (owner && owner !== u.id) await clearLocalData()
  await setMeta('owner', u.id)
  setCachedUser(u)
  setCurrentUserId(u.id)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start from the cached user so the app opens instantly, even in airplane mode.
  const [user, setUser] = useState<CachedUser | null>(() => getCachedUser())
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const s = data.session
        if (s?.user && alive) {
          const u = { id: s.user.id, email: s.user.email ?? '' }
          await adoptUser(u)
          setUser(u)
        }
        // No session + offline: keep the cached user; sync resumes when online.
      })
      .finally(() => alive && setReady(true))

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        // Session revoked/expired server-side. Keep local data (it may contain unsynced rows);
        // it is reused if the same account signs back in.
        setCachedUser(null)
        setCurrentUserId(null)
        setUser(null)
      } else if (session?.user) {
        const u = { id: session.user.id, email: session.user.email ?? '' }
        setCachedUser(u)
        setCurrentUserId(u.id)
        setUser((prev) => (prev?.id === u.id ? prev : u))
      }
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email atau password salah.' : error.message)
    const u = { id: data.user.id, email: data.user.email ?? email }
    await adoptUser(u)
    setUser(u)
    try {
      await navigator.storage?.persist?.()
    } catch {
      /* not supported */
    }
  }, [])

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut({ scope: 'local' })
    await clearLocalData()
    setCachedUser(null)
    setCurrentUserId(null)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, ready, signIn, signOut }), [user, ready, signIn, signOut])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth outside AuthProvider')
  return ctx
}
