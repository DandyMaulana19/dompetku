import Dexie, { type EntityTable } from 'dexie'
import type { Budget, Category, Transaction, Wallet } from './types'

export interface MetaRow {
  key: string
  value: string
}

export class AppDB extends Dexie {
  wallets!: EntityTable<Wallet, 'id'>
  categories!: EntityTable<Category, 'id'>
  transactions!: EntityTable<Transaction, 'id'>
  budgets!: EntityTable<Budget, 'id'>
  meta!: EntityTable<MetaRow, 'key'>

  constructor() {
    super('dompetku')
    this.version(1).stores({
      wallets: 'id, _dirty',
      categories: 'id, _dirty',
      transactions: 'id, _dirty, date, wallet_id, to_wallet_id, category_id',
      budgets: 'id, _dirty, month',
      meta: 'key',
    })
  }
}

export const db = new AppDB()

export async function getMeta(key: string): Promise<string | undefined> {
  return (await db.meta.get(key))?.value
}

export async function setMeta(key: string, value: string): Promise<void> {
  await db.meta.put({ key, value })
}

export async function clearLocalData(): Promise<void> {
  await db.transaction('rw', [db.wallets, db.categories, db.transactions, db.budgets, db.meta], async () => {
    await Promise.all([db.wallets.clear(), db.categories.clear(), db.transactions.clear(), db.budgets.clear(), db.meta.clear()])
  })
}
