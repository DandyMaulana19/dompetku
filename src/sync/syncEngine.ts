import { db, getMeta, setMeta } from '../lib/db'
import { onLocalChange } from '../lib/events'
import { supabase } from '../lib/supabase'
import { TABLES, type BaseRow, type TableName } from '../lib/types'
import { mergeRows } from './merge'

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error' | 'signed-out'
export interface SyncStatus {
  state: SyncState
  pending: number
  lastSyncedAt: string | null
  error: string | null
}

const PAGE = 1000
/** Re-read a small window behind the cursor so rows committed slightly out of order are never missed. */
const CURSOR_OVERLAP_MS = 60_000
const EPOCH = '1970-01-01T00:00:00.000Z'

let status: SyncStatus = { state: 'idle', pending: 0, lastSyncedAt: null, error: null }
const listeners = new Set<(s: SyncStatus) => void>()

function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  listeners.forEach((l) => l(status))
}

export function getSyncStatus(): SyncStatus {
  return status
}

export function subscribeSync(fn: (s: SyncStatus) => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export async function countPending(): Promise<number> {
  const counts = await Promise.all(TABLES.map((t) => db.table(t).where('_dirty').equals(1).count()))
  return counts.reduce((a, b) => a + b, 0)
}

async function refreshPending() {
  setStatus({ pending: await countPending() })
}

async function push(table: TableName) {
  const t = db.table<BaseRow, string>(table)
  const dirty = await t.where('_dirty').equals(1).toArray()
  for (let i = 0; i < dirty.length; i += 500) {
    const chunk = dirty.slice(i, i + 500)
    const payload = chunk.map((row) => {
      const { _dirty: _d, server_updated_at: _s, ...rest } = row
      void _d
      void _s
      return rest
    })
    const { error } = await supabase!.from(table).upsert(payload, { onConflict: 'id' })
    if (error) throw new Error(`${table}: ${error.message}`)
    // Only mark clean if the row wasn't edited again while the request was in flight.
    await db.transaction('rw', t, async () => {
      for (const sent of chunk) {
        await t
          .where('id')
          .equals(sent.id)
          .modify((r) => {
            if (r.updated_at === sent.updated_at) r._dirty = 0
          })
      }
    })
  }
}

async function pull(table: TableName, userId: string) {
  const key = `cursor:${table}`
  const saved = (await getMeta(key)) ?? EPOCH
  let cursor = saved === EPOCH ? EPOCH : new Date(Date.parse(saved) - CURSOR_OVERLAP_MS).toISOString()
  let maxSeen = saved
  for (;;) {
    const { data, error } = await supabase!
      .from(table)
      .select('*')
      .gt('server_updated_at', cursor)
      .order('server_updated_at', { ascending: true })
      .limit(PAGE)
    if (error) throw new Error(`${table}: ${error.message}`)
    if (!data?.length) break
    await mergeRows(table, data as BaseRow[], { source: 'remote', userId })
    const last = (data[data.length - 1] as BaseRow).server_updated_at!
    if (Date.parse(last) > Date.parse(maxSeen)) maxSeen = last
    if (data.length < PAGE) break
    cursor = last
  }
  if (maxSeen !== saved) await setMeta(key, maxSeen)
}

let running: Promise<void> | null = null
let again = false

/** Push local changes then pull remote ones. Safe to call often; runs are serialized. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    try {
      do {
        again = false
        await runOnce()
      } while (again)
    } finally {
      running = null
    }
  })()
  return running
}

async function runOnce() {
  await refreshPending()
  if (!supabase) return
  if (!navigator.onLine) return setStatus({ state: 'offline' })
  const { data } = await supabase.auth.getSession()
  const userId = data.session?.user.id
  if (!userId) return setStatus({ state: 'signed-out' })
  setStatus({ state: 'syncing', error: null })
  try {
    // Parents first so references exist on other devices before children arrive.
    for (const t of TABLES) await push(t)
    for (const t of TABLES) await pull(t, userId)
    setStatus({ state: 'idle', lastSyncedAt: new Date().toISOString(), error: null })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    setStatus({ state: navigator.onLine ? 'error' : 'offline', error: msg })
  } finally {
    await refreshPending()
  }
}

let debounce: ReturnType<typeof setTimeout> | undefined
export function requestSync(delay = 1500) {
  clearTimeout(debounce)
  debounce = setTimeout(() => void syncNow(), delay)
}

/** Wire up automatic sync. Returns a cleanup function. */
export function startAutoSync(): () => void {
  const offChange = onLocalChange(() => {
    void refreshPending()
    requestSync()
  })
  const onOnline = () => requestSync(300)
  const onOffline = () => setStatus({ state: 'offline' })
  const onVisible = () => document.visibilityState === 'visible' && requestSync(300)
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  document.addEventListener('visibilitychange', onVisible)
  const interval = setInterval(() => navigator.onLine && void syncNow(), 60_000)
  void syncNow()
  return () => {
    offChange()
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
    document.removeEventListener('visibilitychange', onVisible)
    clearInterval(interval)
    clearTimeout(debounce)
  }
}
