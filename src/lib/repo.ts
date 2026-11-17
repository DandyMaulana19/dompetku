import { db } from './db'
import { emitLocalChange } from './events'
import { nowIso, newId, stableId } from './id'
import { requireUserId } from './session'
import type { BaseRow, Budget, Category, RowOf, TableName } from './types'

type Editable<T extends TableName> = Omit<RowOf<T>, keyof BaseRow>

/** Create or update a row locally; it is marked dirty and pushed by the sync engine. */
export async function saveRow<T extends TableName>(
  table: T,
  data: Editable<T> & { id?: string },
): Promise<RowOf<T>> {
  const t = db.table<RowOf<T>, string>(table)
  const now = nowIso()
  const id = data.id ?? newId()
  const existing = await t.get(id)
  const row = {
    ...(existing ?? {}),
    ...data,
    id,
    user_id: requireUserId(),
    created_at: existing?.created_at ?? now,
    updated_at: now,
    deleted_at: null,
    server_updated_at: existing?.server_updated_at ?? null,
    _dirty: 1,
  } as RowOf<T>
  await t.put(row)
  emitLocalChange()
  return row
}

/** Soft delete (tombstone) so the deletion syncs to other devices. */
export async function deleteRow(table: TableName, id: string): Promise<void> {
  const now = nowIso()
  await db.table<BaseRow, string>(table).update(id, { deleted_at: now, updated_at: now, _dirty: 1 })
  emitLocalChange()
}

export async function budgetId(categoryId: string, month: string): Promise<string> {
  return stableId(`budget:${requireUserId()}:${categoryId}:${month}`)
}

export async function setBudget(categoryId: string, month: string, amount: number): Promise<Budget> {
  return saveRow('budgets', { id: await budgetId(categoryId, month), category_id: categoryId, month, amount })
}

type Seed = Pick<Category, 'name' | 'kind' | 'bucket' | 'icon' | 'color'>
/** Colours borrowed from Rupiah notes: 100rb red, 50rb blue, 20rb green, 10rb purple, 5rb brown, 2rb grey. */
export const NOTE_COLORS = ['#c8323a', '#24589e', '#2f7a50', '#6e4a9e', '#8a5a35', '#6b7280', '#b07a1f', '#2b7f86']

export const DEFAULT_CATEGORIES: Seed[] = [
  { name: 'Makan & minum', kind: 'expense', bucket: 'needs', icon: '🍜', color: '#c8323a' },
  { name: 'Transportasi', kind: 'expense', bucket: 'needs', icon: '🛵', color: '#24589e' },
  { name: 'Tagihan & utilitas', kind: 'expense', bucket: 'needs', icon: '💡', color: '#8a5a35' },
  { name: 'Belanja kebutuhan', kind: 'expense', bucket: 'needs', icon: '🛒', color: '#2f7a50' },
  { name: 'Kesehatan', kind: 'expense', bucket: 'needs', icon: '💊', color: '#2b7f86' },
  { name: 'Cicilan & utang', kind: 'expense', bucket: 'needs', icon: '🏦', color: '#6b7280' },
  { name: 'Hiburan', kind: 'expense', bucket: 'wants', icon: '🎮', color: '#6e4a9e' },
  { name: 'Belanja pribadi', kind: 'expense', bucket: 'wants', icon: '🛍️', color: '#b07a1f' },
  { name: 'Langganan', kind: 'expense', bucket: 'wants', icon: '📺', color: '#6e4a9e' },
  { name: 'Tabungan & investasi', kind: 'expense', bucket: 'savings', icon: '🌱', color: '#2f7a50' },
  { name: 'Lainnya', kind: 'expense', bucket: 'wants', icon: '📦', color: '#6b7280' },
  { name: 'Gaji', kind: 'income', bucket: 'income', icon: '💼', color: '#2f7a50' },
  { name: 'Bonus', kind: 'income', bucket: 'income', icon: '🎁', color: '#24589e' },
  { name: 'Pemasukan lain', kind: 'income', bucket: 'income', icon: '💰', color: '#b07a1f' },
]

/**
 * Seed default categories + a cash wallet the first time a user uses the app.
 * Ids are deterministic per user, so seeding on two offline devices doesn't duplicate.
 */
export async function seedDefaults(): Promise<void> {
  const uid = requireUserId()
  const flag = `seeded:${uid}`
  if (await db.meta.get(flag)) return
  const hasAny = (await db.categories.count()) > 0 || (await db.wallets.count()) > 0
  if (!hasAny) {
    for (const c of DEFAULT_CATEGORIES) {
      await saveRow('categories', { ...c, id: await stableId(`category:${uid}:${c.name}`) })
    }
    await saveRow('wallets', {
      id: await stableId(`wallet:${uid}:tunai`),
      name: 'Tunai',
      type: 'cash',
      initial_balance: 0,
      color: '#2f7a50',
      archived: false,
    })
  }
  await db.meta.put({ key: flag, value: '1' })
}
