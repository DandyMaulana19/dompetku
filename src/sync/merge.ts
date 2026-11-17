import { db } from '../lib/db'
import type { BaseRow, TableName } from '../lib/types'

export type MergeDecision = 'insert' | 'update' | 'delete' | 'skip'

const ts = (s: string | null | undefined) => (s ? Date.parse(s) : 0)

/**
 * Last-write-wins by `updated_at`. Pure, so it is shared by the sync pull
 * and by JSON import, and is unit-tested.
 */
export function decideMerge(local: BaseRow | undefined, incoming: BaseRow): MergeDecision {
  if (!local) return incoming.deleted_at ? 'skip' : 'insert'
  if (ts(incoming.updated_at) <= ts(local.updated_at)) return 'skip'
  if (incoming.deleted_at && !local.deleted_at) return 'delete'
  return 'update'
}

export interface MergeSummary {
  insert: number
  update: number
  delete: number
  skip: number
}

export const emptySummary = (): MergeSummary => ({ insert: 0, update: 0, delete: 0, skip: 0 })

function strip<T extends BaseRow>(row: T): T {
  const { _dirty: _d, ...rest } = row
  void _d
  return rest as T
}

/**
 * Merge rows into IndexedDB.
 * - source 'remote' (pull): result rows are clean (`_dirty: 0`), server_updated_at kept.
 * - source 'import' (JSON file): result rows are dirty so they get pushed to Supabase,
 *   and user_id is rewritten to the current user.
 */
export async function mergeRows(
  table: TableName,
  rows: BaseRow[],
  opts: { source: 'remote' | 'import'; userId: string; dryRun?: boolean },
): Promise<MergeSummary> {
  const summary = emptySummary()
  const t = db.table<BaseRow, string>(table)
  await db.transaction(opts.dryRun ? 'r' : 'rw', t, async () => {
    const existing = await t.bulkGet(rows.map((r) => r.id))
    const toPut: BaseRow[] = []
    rows.forEach((incoming, i) => {
      const local = existing[i]
      const decision = decideMerge(local, incoming)
      summary[decision]++
      if (decision === 'skip') {
        // Same version echoed back from the server: just record the server cursor.
        if (opts.source === 'remote' && local && !local._dirty && local.updated_at === incoming.updated_at) {
          toPut.push({ ...local, server_updated_at: incoming.server_updated_at ?? local.server_updated_at })
        }
        return
      }
      const clean = strip(incoming)
      toPut.push(
        opts.source === 'remote'
          ? { ...clean, _dirty: 0 }
          : { ...clean, user_id: opts.userId, server_updated_at: local?.server_updated_at ?? null, _dirty: 1 },
      )
    })
    if (!opts.dryRun && toPut.length) await t.bulkPut(toPut)
  })
  return summary
}
