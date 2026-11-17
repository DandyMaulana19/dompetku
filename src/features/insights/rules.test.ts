import { describe, expect, it } from 'vitest'
import type { Budget, Category, Transaction } from '../../lib/types'
import { budgetTips, buildInsights, emergencyFundTip, investingPathTip, overspendTips, rule503020Tip, savingsRateTip } from './rules'

const base = { user_id: 'u', created_at: '', updated_at: '', deleted_at: null }
const cat = (id: string, bucket: Category['bucket'], kind: Category['kind'] = 'expense', name = id): Category => ({ ...base, id, name, kind, bucket, icon: '', color: '' })
let n = 0
const tx = (type: Transaction['type'], amount: number, date: string, category_id: string | null = 'food'): Transaction => ({ ...base, id: String(n++), type, amount, wallet_id: 'w', to_wallet_id: null, category_id, date, note: '' })

const cats = [cat('food', 'needs'), cat('fun', 'wants'), cat('invest', 'savings'), cat('salary', 'income', 'income'), cat('debt', 'needs', 'expense', 'Cicilan & Utang')]

describe('savingsRateTip', () => {
  it('flags deficit, low, ok and good rates', () => {
    expect(savingsRateTip(1000, 1200)?.level).toBe('alert')
    expect(savingsRateTip(1000, 950)?.id).toBe('savings-low')
    expect(savingsRateTip(1000, 850)?.id).toBe('savings-ok')
    expect(savingsRateTip(1000, 700)?.id).toBe('savings-good')
    expect(savingsRateTip(0, 100)).toBeNull()
  })
})

describe('rule503020Tip', () => {
  it('warns when wants exceed 30%', () => {
    const txs = [tx('expense', 400, '2026-11-02', 'fun'), tx('expense', 300, '2026-11-02', 'food')]
    expect(rule503020Tip(txs, cats, '2026-11', 1000)?.id).toBe('503020-wants')
  })
  it('ok when balanced', () => {
    const txs = [tx('expense', 450, '2026-11-02', 'food'), tx('expense', 250, '2026-11-02', 'fun'), tx('expense', 200, '2026-11-02', 'invest')]
    expect(rule503020Tip(txs, cats, '2026-11', 1000)?.id).toBe('503020-ok')
  })
})

describe('emergencyFundTip', () => {
  it('scales with months of expenses', () => {
    expect(emergencyFundTip(2_000_000, 1_000_000)?.id).toBe('emergency-low')
    expect(emergencyFundTip(4_000_000, 1_000_000)?.id).toBe('emergency-mid')
    expect(emergencyFundTip(7_000_000, 1_000_000)?.id).toBe('emergency-ok')
    expect(emergencyFundTip(1, 0)).toBeNull()
    expect(emergencyFundTip(-45_000, 45_000)?.id).toBe('emergency-none')
  })
})

describe('investingPathTip', () => {
  it('orders fund → debt → invest', () => {
    expect(investingPathTip(100, 1000, false).id).toBe('path-fund')
    expect(investingPathTip(5000, 1000, true).id).toBe('path-debt')
    expect(investingPathTip(5000, 1000, false).id).toBe('path-invest')
  })
})

describe('budgetTips', () => {
  const b = (amount: number): Budget => ({ ...base, id: 'b1', category_id: 'food', month: '2026-11', amount })
  it('alerts over budget and warns when burning too fast', () => {
    const txs = [tx('expense', 900_000, '2026-11-03')]
    expect(budgetTips(txs, cats, [b(800_000)], '2026-11', 0.5)[0].level).toBe('alert')
    expect(budgetTips(txs, cats, [b(1_000_000)], '2026-11', 0.3)[0].level).toBe('warning')
    expect(budgetTips(txs, cats, [b(1_000_000)], '2026-11', 0.95)).toHaveLength(0)
  })
})

describe('overspendTips', () => {
  it('detects a category rising >30% vs 3-month average', () => {
    const txs = [tx('expense', 500_000, '2026-08-10'), tx('expense', 500_000, '2026-09-10'), tx('expense', 500_000, '2026-10-10'), tx('expense', 900_000, '2026-11-10')]
    expect(overspendTips(txs, cats, '2026-11', 0.6)).toHaveLength(1)
    expect(overspendTips(txs.slice(0, 3).concat(tx('expense', 550_000, '2026-11-10')), cats, '2026-11', 0.6)).toHaveLength(0)
  })
})

describe('buildInsights', () => {
  it('returns an onboarding tip with no data', () => {
    expect(buildInsights({ transactions: [], categories: cats, budgets: [], totalBalance: 0, month: '2026-11', dayOfMonth: 15, daysInMonth: 30 })[0].id).toBe('empty')
  })
  it('sorts alerts first and detects debt spending', () => {
    const txs = [tx('income', 5_000_000, '2026-11-01', 'salary'), tx('expense', 6_000_000, '2026-11-02', 'debt')]
    const tips = buildInsights({ transactions: txs, categories: cats, budgets: [], totalBalance: 100_000_000, month: '2026-11', dayOfMonth: 15, daysInMonth: 30 })
    expect(tips[0].level).toBe('alert')
    expect(tips.some((t) => t.id === 'path-debt')).toBe(true)
  })
})
