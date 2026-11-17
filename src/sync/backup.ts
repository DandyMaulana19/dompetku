import { z } from 'zod'
import { db } from '../lib/db'
import { emitLocalChange } from '../lib/events'
import { requireUserId } from '../lib/session'
import { TABLES, type BaseRow, type Category, type Transaction, type Wallet } from '../lib/types'
import { emptySummary, mergeRows, type MergeSummary } from './merge'

export const BACKUP_APP = 'dompetku'
export const SCHEMA_VERSION = 1

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'tanggal tidak valid')
const base = {
  id: z.uuid(),
  user_id: z.string(),
  created_at: iso,
  updated_at: iso,
  deleted_at: iso.nullable(),
}
const money = z.number().int().min(0).max(1e15)

const BackupSchema = z.object({
  app: z.literal(BACKUP_APP),
  schemaVersion: z.number().int().max(SCHEMA_VERSION),
  exportedAt: iso,
  data: z.object({
    wallets: z.array(
      z.object({ ...base, name: z.string().min(1).max(60), type: z.enum(['cash', 'bank', 'ewallet']), initial_balance: z.number().int(), color: z.string().max(20), archived: z.boolean() }),
    ),
    categories: z.array(
      z.object({ ...base, name: z.string().min(1).max(60), kind: z.enum(['income', 'expense']), bucket: z.enum(['needs', 'wants', 'savings', 'income']), icon: z.string().max(16), color: z.string().max(20), hidden: z.boolean().optional() }),
    ),
    transactions: z.array(
      z.object({ ...base, type: z.enum(['income', 'expense', 'transfer']), amount: money.min(1), wallet_id: z.uuid(), to_wallet_id: z.uuid().nullable(), category_id: z.uuid().nullable(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), note: z.string().max(500) }),
    ),
    budgets: z.array(z.object({ ...base, category_id: z.uuid(), month: z.string().regex(/^\d{4}-\d{2}$/), amount: money })),
  }),
})
export type Backup = z.infer<typeof BackupSchema>

export async function buildBackup(): Promise<Backup> {
  const data = Object.fromEntries(
    await Promise.all(
      TABLES.map(async (t) => {
        const rows = (await db.table<BaseRow>(t).toArray()).map((row) => {
          const { _dirty: _d, server_updated_at: _s, ...rest } = row
          void _d
          void _s
          return rest
        })
        return [t, rows]
      }),
    ),
  ) as Backup['data']
  return { app: BACKUP_APP, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data }
}

export function parseBackup(text: string): Backup {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('File bukan JSON yang valid.')
  }
  const res = BackupSchema.safeParse(json)
  if (!res.success) throw new Error('Format backup tidak dikenali: ' + res.error.issues[0]?.message)
  return res.data
}

export type ImportPreview = Record<(typeof TABLES)[number], MergeSummary>

async function runMerge(b: Backup, dryRun: boolean): Promise<ImportPreview> {
  const userId = requireUserId()
  const out = {} as ImportPreview
  for (const t of TABLES) {
    out[t] = b.data[t].length ? await mergeRows(t, b.data[t] as BaseRow[], { source: 'import', userId, dryRun }) : emptySummary()
  }
  return out
}

export const previewImport = (b: Backup) => runMerge(b, true)

export async function applyImport(b: Backup): Promise<ImportPreview> {
  const res = await runMerge(b, false)
  emitLocalChange()
  return res
}

function csvCell(v: string | number): string {
  let s = String(v)
  // Neutralize spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = `'${s}`
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function buildTransactionsCsv(): Promise<string> {
  const [txs, wallets, cats] = await Promise.all([db.transactions.toArray(), db.wallets.toArray(), db.categories.toArray()])
  const wName = new Map(wallets.map((w: Wallet) => [w.id, w.name]))
  const cName = new Map(cats.map((c: Category) => [c.id, c.name]))
  const label = { income: 'Pemasukan', expense: 'Pengeluaran', transfer: 'Transfer' }
  const rows = txs
    .filter((t: Transaction) => !t.deleted_at)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => [t.date, label[t.type], wName.get(t.wallet_id) ?? '', t.to_wallet_id ? (wName.get(t.to_wallet_id) ?? '') : '', t.category_id ? (cName.get(t.category_id) ?? '') : '', t.type === 'expense' ? -t.amount : t.amount, t.note])
  const header = ['Tanggal', 'Tipe', 'Dompet', 'Ke Dompet', 'Kategori', 'Nominal', 'Catatan']
  return '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

export function downloadFile(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
