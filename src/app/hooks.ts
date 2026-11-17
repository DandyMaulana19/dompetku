import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { getSyncStatus, subscribeSync, type SyncStatus } from '../sync/syncEngine'
import type { Budget, Category, Transaction, Wallet } from '../lib/types'

const EMPTY: never[] = []

export const useWallets = (): Wallet[] => useLiveQuery(async () => (await db.wallets.toArray()).filter((w) => !w.deleted_at).sort((a, b) => a.created_at.localeCompare(b.created_at)), []) ?? EMPTY
export const useCategories = (): Category[] => useLiveQuery(async () => (await db.categories.toArray()).filter((c) => !c.deleted_at).sort((a, b) => a.name.localeCompare(b.name, 'id')), []) ?? EMPTY
export const useTransactions = (): Transaction[] =>
  useLiveQuery(async () => (await db.transactions.orderBy('date').reverse().toArray()).filter((t) => !t.deleted_at), []) ?? EMPTY
export const useBudgets = (): Budget[] => useLiveQuery(async () => (await db.budgets.toArray()).filter((b) => !b.deleted_at), []) ?? EMPTY

export function useSyncStatus(): SyncStatus {
  const [s, setS] = useState(getSyncStatus)
  useEffect(() => subscribeSync(setS), [])
  return s
}

export function useOnline(): boolean {
  const [on, setOn] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return on
}
