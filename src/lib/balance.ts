import type { Transaction, Wallet } from './types'

export const alive = <T extends { deleted_at: string | null }>(rows: T[]) => rows.filter((r) => !r.deleted_at)

/** Wallet balance = initial balance + income - expense ± transfers. Never stored, so it can't conflict. */
export function computeBalances(wallets: Wallet[], txs: Transaction[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const w of alive(wallets)) map.set(w.id, w.initial_balance)
  for (const t of alive(txs)) {
    const add = (id: string | null, v: number) => {
      if (id && map.has(id)) map.set(id, (map.get(id) ?? 0) + v)
    }
    if (t.type === 'income') add(t.wallet_id, t.amount)
    else if (t.type === 'expense') add(t.wallet_id, -t.amount)
    else {
      add(t.wallet_id, -t.amount)
      add(t.to_wallet_id, t.amount)
    }
  }
  return map
}

export function totalBalance(wallets: Wallet[], txs: Transaction[]): number {
  const balances = computeBalances(wallets, txs)
  return alive(wallets)
    .filter((w) => !w.archived)
    .reduce((s, w) => s + (balances.get(w.id) ?? 0), 0)
}

export interface MonthTotals {
  income: number
  expense: number
}

/** Transfers are excluded: they move money, they don't create or spend it. */
export function monthTotals(txs: Transaction[], month: string): MonthTotals {
  let income = 0
  let expense = 0
  for (const t of alive(txs)) {
    if (!t.date.startsWith(month)) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense }
}

export function expenseByCategory(txs: Transaction[], month: string): Map<string, number> {
  const map = new Map<string, number>()
  for (const t of alive(txs)) {
    if (t.type !== 'expense' || !t.date.startsWith(month) || !t.category_id) continue
    map.set(t.category_id, (map.get(t.category_id) ?? 0) + t.amount)
  }
  return map
}
