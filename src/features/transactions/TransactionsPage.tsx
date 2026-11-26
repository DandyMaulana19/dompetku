import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useCategories, useTransactions, useWallets } from '../../app/hooks'
import { IconSearch } from '../../components/icons'
import { MonthPicker } from '../../components/MonthPicker'
import { Button, Empty, Group, Segmented, cx } from '../../components/ui'
import { monthTotals } from '../../lib/balance'
import { formatDay, monthStr, todayStr } from '../../lib/dates'
import { formatInput } from '../../lib/money'
import type { TransactionType } from '../../lib/types'
import { TransactionItem } from './TransactionItem'

type Filter = 'all' | TransactionType

export function TransactionsPage() {
  const txs = useTransactions()
  const cats = useCategories()
  const wallets = useWallets()
  const [month, setMonth] = useState(monthStr())
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [walletId, setWalletId] = useState('')

  const catMap = useMemo(() => new Map(cats.map((c) => [c.id, c])), [cats])
  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return txs.filter((t) => {
      if (!t.date.startsWith(month)) return false
      if (filter !== 'all' && t.type !== filter) return false
      if (walletId && t.wallet_id !== walletId && t.to_wallet_id !== walletId) return false
      if (!needle) return true
      const hay = `${t.note} ${t.category_id ? (catMap.get(t.category_id)?.name ?? '') : ''} ${t.amount}`.toLowerCase()
      return hay.includes(needle)
    })
  }, [txs, month, filter, walletId, q, catMap])

  const groups = useMemo(() => {
    const map = new Map<string, typeof filtered>()
    for (const t of filtered) map.set(t.date, [...(map.get(t.date) ?? []), t])
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [filtered])
  const totals = monthTotals(filtered, month)
  const today = todayStr()

  return (
    <>
      <label className="mb-3 flex h-9 items-center gap-1.5 rounded-[10px] bg-fill px-2 text-label-2">
        <IconSearch width={18} height={18} />
        <input type="search" placeholder="Cari" value={q} onChange={(e) => setQ(e.target.value)} className="w-full bg-transparent text-label outline-none placeholder:text-label-2" />
      </label>
      <Segmented<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'expense', label: 'Keluar' },
          { value: 'income', label: 'Masuk' },
          { value: 'transfer', label: 'Transfer' },
        ]}
      />
      {wallets.length > 1 && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          {[{ id: '', name: 'Semua dompet' }, ...wallets].map((w) => (
            <button key={w.id} onClick={() => setWalletId(w.id)} className={cx('h-8 shrink-0 rounded-full px-3.5 text-[15px]', walletId === w.id ? 'bg-tint text-white' : 'bg-card text-label')}>
              {w.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4">
        <MonthPicker value={month} onChange={setMonth} />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-[10px] bg-card px-4 py-3">
          <p className="text-[13px] text-label-2">Masuk</p>
          <p className="num font-semibold text-green">+{formatInput(totals.income) || '0'}</p>
        </div>
        <div className="rounded-[10px] bg-card px-4 py-3">
          <p className="text-[13px] text-label-2">Keluar</p>
          <p className="num font-semibold">−{formatInput(totals.expense) || '0'}</p>
        </div>
      </div>

      {groups.length === 0 ? (
        <Empty
          title={txs.length ? 'Tidak Ada Hasil' : 'Belum Ada Transaksi'}
          action={
            !txs.length && (
              <Link to="/transactions/new">
                <Button>Catat Transaksi</Button>
              </Link>
            )
          }
        >
          {txs.length ? 'Coba ganti bulan, filter, atau kata pencarian.' : 'Semua yang kamu catat akan muncul di sini, dikelompokkan per hari.'}
        </Empty>
      ) : (
        groups.map(([date, items]) => {
          const net = items.reduce((s, t) => s + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0)
          return (
            <Group
              key={date}
              header={date === today ? 'Hari ini' : formatDay(date)}
              action={<span className={cx('num text-[13px]', net > 0 ? 'text-green' : 'text-label-2')}>{net > 0 ? '+' : net < 0 ? '−' : ''}{formatInput(Math.abs(net)) || '0'}</span>}
              className="!mb-6"
            >
              {items.map((t) => (
                <TransactionItem key={t.id} t={t} cats={catMap} wallets={walletMap} showTimes />
              ))}
            </Group>
          )
        })
      )}
    </>
  )
}
