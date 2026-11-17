import { describe, expect, it } from 'vitest'
import { computeBalances, expenseByCategory, monthTotals, totalBalance } from './balance'
import type { Transaction, Wallet } from './types'

const base = { user_id: 'u', created_at: '', updated_at: '', deleted_at: null }
const w = (id: string, initial = 0, archived = false): Wallet => ({ ...base, id, name: id, type: 'cash', initial_balance: initial, color: '', archived })
const t = (p: Partial<Transaction>): Transaction => ({ ...base, id: Math.random().toString(), type: 'expense', amount: 0, wallet_id: 'a', to_wallet_id: null, category_id: 'c1', date: '2026-11-05', note: '', ...p })

describe('balances', () => {
  const wallets = [w('a', 100_000), w('b'), w('old', 999, true)]
  const txs = [
    t({ type: 'income', amount: 50_000, category_id: 'gaji' }),
    t({ type: 'expense', amount: 20_000 }),
    t({ type: 'transfer', amount: 30_000, to_wallet_id: 'b', category_id: null }),
    t({ type: 'expense', amount: 1_000_000, deleted_at: '2026-11-06T00:00:00Z' }),
  ]
  it('computes per wallet incl. transfers, ignoring deleted', () => {
    const b = computeBalances(wallets, txs)
    expect(b.get('a')).toBe(100_000)
    expect(b.get('b')).toBe(30_000)
  })
  it('total excludes archived wallets', () => {
    expect(totalBalance(wallets, txs)).toBe(130_000)
  })
  it('month totals exclude transfers', () => {
    expect(monthTotals(txs, '2026-11')).toEqual({ income: 50_000, expense: 20_000 })
    expect(monthTotals(txs, '2026-10')).toEqual({ income: 0, expense: 0 })
  })
  it('groups expense by category', () => {
    expect(expenseByCategory(txs, '2026-11').get('c1')).toBe(20_000)
  })
})
