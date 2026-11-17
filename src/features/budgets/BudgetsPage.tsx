import { useMemo, useState } from 'react'
import { useBudgets, useCategories, useTransactions } from '../../app/hooks'
import { MonthPicker } from '../../components/MonthPicker'
import { Sheet } from '../../components/Sheet'
import { AmountInput, Button, Card, EmojiIcon, Group, Progress, Row, cx, rp } from '../../components/ui'
import { expenseByCategory } from '../../lib/balance'
import { monthStr, shiftMonth } from '../../lib/dates'
import { formatInput } from '../../lib/money'
import { setBudget } from '../../lib/repo'
import type { Category } from '../../lib/types'

export function BudgetsPage() {
  const cats = useCategories().filter((c) => c.kind === 'expense')
  const txs = useTransactions()
  const budgets = useBudgets()
  const [month, setMonth] = useState(monthStr())
  const [editing, setEditing] = useState<{ cat: Category; amount: number } | null>(null)

  const spent = useMemo(() => expenseByCategory(txs, month), [txs, month])
  const budgetOf = useMemo(() => new Map(budgets.filter((b) => b.month === month).map((b) => [b.category_id, b.amount])), [budgets, month])
  const prevBudgets = budgets.filter((b) => b.month === shiftMonth(month, -1) && b.amount > 0)

  const totalBudget = [...budgetOf.values()].reduce((a, b) => a + b, 0)
  const used = cats.filter((c) => budgetOf.get(c.id)).reduce((s, c) => s + (spent.get(c.id) ?? 0), 0)
  const left = totalBudget - used

  const withBudget = cats.filter((c) => (budgetOf.get(c.id) ?? 0) > 0)
  // Turned-off categories drop out of the list unless they already have a budget this month.
  const without = cats.filter((c) => !budgetOf.get(c.id) && !c.hidden)

  async function copyPrev() {
    for (const b of prevBudgets) if (!budgetOf.get(b.category_id)) await setBudget(b.category_id, month, b.amount)
  }
  async function save() {
    if (!editing) return
    await setBudget(editing.cat.id, month, editing.amount)
    setEditing(null)
  }

  return (
    <>
      <MonthPicker value={month} onChange={setMonth} />

      {totalBudget > 0 ? (
        <Card className="mb-8 px-4 pt-3.5 pb-4">
          <p className="text-[15px] text-label-2">{left >= 0 ? 'Sisa budget' : 'Melebihi budget'}</p>
          <p className={cx('num mt-0.5 text-[28px] font-semibold tracking-tight', left < 0 && 'text-red')}>{rp(Math.abs(left))}</p>
          <div className="mt-3">
            <Progress value={used / totalBudget} tone={left < 0 ? 'over' : used / totalBudget >= 0.8 ? 'warn' : 'ok'} />
          </div>
          <p className="num mt-2 text-[13px] text-label-2">
            {formatInput(used) || '0'} dari {formatInput(totalBudget)} terpakai
          </p>
        </Card>
      ) : (
        <Card className="mb-8">
          <div className="px-6 py-8 text-center">
            <p className="text-[20px] font-semibold">Belum Ada Budget</p>
            <p className="mx-auto mt-1.5 max-w-[30ch] text-[15px] leading-snug text-label-2">Pilih kategori yang paling sering bikin boros, lalu beri batas bulanan.</p>
            {prevBudgets.length > 0 && (
              <Button variant="secondary" className="mt-5" onClick={copyPrev}>
                Pakai Budget Bulan Lalu
              </Button>
            )}
          </div>
        </Card>
      )}

      {withBudget.length > 0 && (
        <Group header="Dipantau">
          {withBudget.map((cat) => {
            const b = budgetOf.get(cat.id)!
            const s = spent.get(cat.id) ?? 0
            const r = s / b
            return (
              <button key={cat.id} onClick={() => setEditing({ cat, amount: b })} className="flex w-full items-center gap-3 pl-4 text-left active:bg-card-press">
                <span className="py-2.5">
                  <EmojiIcon icon={cat.icon} color={cat.color} name={cat.name} />
                </span>
                <span className="row-body flex-1 py-3 pr-4">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate">{cat.name}</span>
                    <span className={cx('num shrink-0 text-[15px]', r > 1 ? 'text-red' : 'text-label-2')}>
                      {formatInput(s) || '0'} / {formatInput(b)}
                    </span>
                  </span>
                  <span className="mt-2 block">
                    <Progress value={r} tone={r > 1 ? 'over' : r >= 0.8 ? 'warn' : 'ok'} />
                  </span>
                </span>
              </button>
            )
          })}
        </Group>
      )}

      <Group header="Belum dibatasi" footer="Ketuk kategori untuk memberi batas bulanan.">
        {without.map((cat) => (
          <Row key={cat.id} leading={<EmojiIcon icon={cat.icon} color={cat.color} name={cat.name} />} title={cat.name} value={(spent.get(cat.id) ?? 0) > 0 ? <span className="num">{formatInput(spent.get(cat.id)!)}</span> : undefined} chevron onClick={() => setEditing({ cat, amount: 0 })} />
        ))}
      </Group>

      <Sheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `${editing.cat.icon && editing.cat.icon !== '•' ? editing.cat.icon + ' ' : ''}${editing.cat.name}` : ''}
        action={
          <button onClick={save} className="font-semibold text-tint">
            Simpan
          </button>
        }
      >
        {editing && (
          <Group header="Batas per bulan" footer="Isi 0 untuk berhenti memantau kategori ini.">
            <AmountInput value={editing.amount} onChange={(amount) => setEditing({ ...editing, amount })} autoFocus label="Batas per bulan" />
          </Group>
        )}
      </Sheet>
    </>
  )
}
