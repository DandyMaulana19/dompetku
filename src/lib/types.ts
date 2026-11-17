export type TableName = 'wallets' | 'categories' | 'transactions' | 'budgets'
export const TABLES: TableName[] = ['wallets', 'categories', 'transactions', 'budgets']

export interface BaseRow {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  deleted_at: string | null
  /** Set by the server trigger; used as pull cursor. */
  server_updated_at?: string | null
  /** Local only: 1 = has changes not yet pushed to Supabase. */
  _dirty?: 0 | 1
}

export type WalletType = 'cash' | 'bank' | 'ewallet'
export interface Wallet extends BaseRow {
  name: string
  type: WalletType
  initial_balance: number
  color: string
  archived: boolean
}

export type CategoryKind = 'income' | 'expense'
/** Used by insights for the 50/30/20 rule. */
export type CategoryBucket = 'needs' | 'wants' | 'savings' | 'income'
export interface Category extends BaseRow {
  name: string
  kind: CategoryKind
  bucket: CategoryBucket
  icon: string
  color: string
  /** Turned off: hidden from pickers and budget list; old transactions keep it. */
  hidden?: boolean
}

export type TransactionType = 'income' | 'expense' | 'transfer'
export interface Transaction extends BaseRow {
  type: TransactionType
  amount: number
  wallet_id: string
  to_wallet_id: string | null
  category_id: string | null
  /** YYYY-MM-DD */
  date: string
  note: string
}

export interface Budget extends BaseRow {
  category_id: string
  /** YYYY-MM */
  month: string
  amount: number
}

export type RowOf<T extends TableName> = T extends 'wallets'
  ? Wallet
  : T extends 'categories'
    ? Category
    : T extends 'transactions'
      ? Transaction
      : Budget
