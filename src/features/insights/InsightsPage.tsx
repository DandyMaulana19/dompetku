import { useMemo } from 'react'
import { useBudgets, useCategories, useTransactions, useWallets } from '../../app/hooks'
import { IconBulb, IconCheck, IconWarning } from '../../components/icons'
import { Group, Row, Tile, cx } from '../../components/ui'
import { monthTotals, totalBalance } from '../../lib/balance'
import { monthStr } from '../../lib/dates'
import { formatInput } from '../../lib/money'
import { averages, buildInsights, type Tip } from './rules'

const LOOK: Record<Tip['level'], { color: string; Icon: typeof IconWarning }> = {
  alert: { color: '#ff3b30', Icon: IconWarning },
  warning: { color: '#ff9500', Icon: IconWarning },
  info: { color: '#007aff', Icon: IconBulb },
  good: { color: '#34c759', Icon: IconCheck },
}

/** A tip as a table cell with a Settings-style tile and a wrapping explanation. */
export function TipRow({ tip }: { tip: Tip }) {
  const { color, Icon } = LOOK[tip.level]
  return (
    <div className="flex items-start gap-3 pl-4">
      <span className="pt-3">
        <Tile color={color}>
          <Icon width={18} height={18} />
        </Tile>
      </span>
      <div className="row-body flex-1 py-3 pr-4">
        <p className="font-semibold leading-snug">{tip.title}</p>
        <p className="mt-0.5 text-[15px] leading-snug text-label-2">{tip.body}</p>
      </div>
    </div>
  )
}

export function InsightsPage() {
  const txs = useTransactions()
  const cats = useCategories()
  const budgets = useBudgets()
  const wallets = useWallets()
  const total = useMemo(() => totalBalance(wallets, txs), [wallets, txs])
  const tips = useMemo(() => buildInsights({ transactions: txs, categories: cats, budgets, totalBalance: total }), [txs, cats, budgets, total])
  const month = monthStr()
  const cur = monthTotals(txs, month)
  const avg = averages(txs, month)
  const rate = cur.income > 0 ? Math.round(((cur.income - cur.expense) / cur.income) * 100) : null
  const runway = avg.expense > 0 ? Math.max(0, total) / avg.expense : null

  return (
    <>
      <Group header="Ringkasan">
        <Row title="Ditabung bulan ini" value={<span className={cx('num', rate !== null && (rate < 10 ? 'text-red' : rate >= 20 ? 'text-green' : 'text-label'))}>{rate === null ? 'Belum ada pemasukan' : `${rate}%`}</span>} />
        <Row title="Saldo cukup untuk" value={<span className="num text-label">{runway === null ? 'Butuh data 1 bulan' : `${runway.toFixed(1).replace('.', ',')} bulan`}</span>} />
        <Row title="Rata-rata keluar/bulan" value={<span className="num text-label">{avg.months ? formatInput(Math.round(avg.expense)) : 'Butuh data 1 bulan'}</span>} />
      </Group>
      <Group
        header="Saran"
        footer="Dihitung otomatis dari catatanmu dengan aturan keuangan umum: rasio tabungan, pembagian 50/30/20, dan dana darurat. Ini bahan belajar, bukan nasihat keuangan atau investasi berlisensi, dan tidak merekomendasikan produk tertentu."
      >
        {tips.map((t) => (
          <TipRow key={t.id} tip={t} />
        ))}
      </Group>
    </>
  )
}
