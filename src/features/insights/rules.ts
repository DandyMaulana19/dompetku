import { alive, expenseByCategory, monthTotals } from '../../lib/balance'
import { lastMonths, monthStr } from '../../lib/dates'
import { formatRupiah } from '../../lib/money'
import type { Budget, Category, Transaction } from '../../lib/types'

export type TipLevel = 'alert' | 'warning' | 'good' | 'info'
export interface Tip {
  id: string
  level: TipLevel
  title: string
  body: string
}

export interface InsightInput {
  transactions: Transaction[]
  categories: Category[]
  budgets: Budget[]
  totalBalance: number
  /** Current month YYYY-MM (injectable for tests). */
  month?: string
  /** Day of month today, 1..31 (injectable for tests). */
  dayOfMonth?: number
  daysInMonth?: number
}

const pct = (n: number) => `${Math.round(n * 100)}%`
const LEVEL_ORDER: Record<TipLevel, number> = { alert: 0, warning: 1, info: 2, good: 3 }

/** Average monthly income/expense over the last `n` complete months (excluding current). */
export function averages(txs: Transaction[], month: string, n = 3) {
  const months = lastMonths(n + 1, month).slice(0, n)
  const totals = months.map((m) => monthTotals(txs, m))
  const active = totals.filter((t) => t.income || t.expense)
  const count = active.length || 1
  return {
    months: active.length,
    income: active.reduce((s, t) => s + t.income, 0) / count,
    expense: active.reduce((s, t) => s + t.expense, 0) / count,
  }
}

export function savingsRateTip(income: number, expense: number): Tip | null {
  if (income <= 0) return null
  const rate = (income - expense) / income
  if (rate < 0)
    return { id: 'savings-negative', level: 'alert', title: 'Pengeluaran melebihi pemasukan', body: `Bulan ini kamu tekor ${formatRupiah(expense - income)}. Tahan dulu pengeluaran yang bukan kebutuhan, dan cek kategori terbesar di bawah.` }
  if (rate < 0.1)
    return { id: 'savings-low', level: 'warning', title: `Rasio tabungan baru ${pct(rate)}`, body: 'Patokan umum: sisihkan minimal 10–20% pemasukan. Coba "bayar diri sendiri dulu": langsung pindahkan tabungan saat gajian, bukan menunggu sisa.' }
  if (rate >= 0.2)
    return { id: 'savings-good', level: 'good', title: `Rasio tabungan ${pct(rate)}, sudah bagus`, body: 'Kamu sudah di atas patokan 20%. Pastikan sisanya punya tujuan jelas: dana darurat dulu, baru tujuan jangka panjang.' }
  return { id: 'savings-ok', level: 'info', title: `Rasio tabungan ${pct(rate)}`, body: 'Sudah lumayan. Naikkan pelan-pelan ke 20% dengan memangkas 1–2 pengeluaran keinginan.' }
}

export function rule503020Tip(txs: Transaction[], categories: Category[], month: string, income: number): Tip | null {
  if (income <= 0) return null
  const bucketOf = new Map(categories.map((c) => [c.id, c.bucket]))
  const spent = { needs: 0, wants: 0, savings: 0 }
  for (const [catId, amount] of expenseByCategory(txs, month)) {
    const b = bucketOf.get(catId)
    if (b === 'needs' || b === 'wants' || b === 'savings') spent[b] += amount
  }
  const needs = spent.needs / income
  const wants = spent.wants / income
  const summary = `Kebutuhan ${pct(needs)} · Keinginan ${pct(wants)} · Tabungan/Investasi ${pct(spent.savings / income)} dari pemasukan.`
  if (wants > 0.3)
    return { id: '503020-wants', level: 'warning', title: 'Porsi "keinginan" di atas 30%', body: `${summary} Aturan 50/30/20 menyarankan keinginan maksimal 30%. Cek langganan, jajan, dan belanja impulsif.` }
  if (needs > 0.5)
    return { id: '503020-needs', level: 'info', title: 'Kebutuhan pokok di atas 50%', body: `${summary} Wajar jika biaya hidup tinggi, tapi cari yang bisa ditekan (tagihan, transport, cicilan) agar ada ruang menabung.` }
  return { id: '503020-ok', level: 'good', title: 'Komposisi 50/30/20 terjaga', body: summary }
}

export function emergencyFundTip(totalBalance: number, avgExpense: number): Tip | null {
  if (avgExpense <= 0) return null
  const months = totalBalance / avgExpense
  const target3 = avgExpense * 3
  const target6 = avgExpense * 6
  if (totalBalance <= 0)
    return { id: 'emergency-none', level: 'warning', title: 'Belum ada dana darurat', body: `Saldo total masih ${formatRupiah(totalBalance)}. Mulai sisihkan sedikit demi sedikit sampai terkumpul 3–6× pengeluaran bulanan (${formatRupiah(target3)} – ${formatRupiah(target6)}).` }
  if (months < 3)
    return { id: 'emergency-low', level: 'warning', title: `Dana darurat baru ${months.toFixed(1).replace('.', ',')}× pengeluaran`, body: `Targetkan minimal 3–6× pengeluaran bulanan (${formatRupiah(target3)} – ${formatRupiah(target6)}) di tempat yang mudah dicairkan, seperti tabungan terpisah atau reksa dana pasar uang. Ini prioritas sebelum investasi berisiko.` }
  if (months < 6)
    return { id: 'emergency-mid', level: 'info', title: 'Dana darurat sudah di jalur aman', body: `Saldomu setara ${months.toFixed(1).replace('.', ',')}× pengeluaran. Lengkapi sampai 6× (${formatRupiah(target6)}) jika penghasilanmu tidak tetap atau ada tanggungan.` }
  return { id: 'emergency-ok', level: 'good', title: 'Dana darurat sudah cukup', body: 'Saldomu ≥ 6× pengeluaran bulanan. Kelebihannya bisa mulai dialokasikan ke tujuan jangka menengah/panjang sesuai profil risikomu.' }
}

export function overspendTips(txs: Transaction[], categories: Category[], month: string, progress: number): Tip[] {
  const now = expenseByCategory(txs, month)
  const prev = lastMonths(4, month).slice(0, 3).map((m) => expenseByCategory(txs, m))
  const name = new Map(categories.map((c) => [c.id, c.name]))
  const tips: Tip[] = []
  for (const [catId, amount] of now) {
    const history = prev.map((m) => m.get(catId) ?? 0).filter((v) => v > 0)
    if (history.length < 2) continue
    const avg = history.reduce((a, b) => a + b, 0) / history.length
    // Compare against the pro-rated average for the part of the month that has passed.
    if (avg > 0 && amount > avg * 1.3 && amount - avg > 50_000 && amount > avg * Math.max(progress, 0.5)) {
      tips.push({ id: `overspend-${catId}`, level: 'warning', title: `${name.get(catId) ?? 'Kategori'} naik ${pct(amount / avg - 1)}`, body: `Bulan ini ${formatRupiah(amount)}, padahal rata-rata 3 bulan terakhir ${formatRupiah(avg)}.` })
    }
  }
  return tips
}

export function budgetTips(txs: Transaction[], categories: Category[], budgets: Budget[], month: string, progress: number): Tip[] {
  const spent = expenseByCategory(txs, month)
  const name = new Map(categories.map((c) => [c.id, c.name]))
  const tips: Tip[] = []
  for (const b of alive(budgets)) {
    if (b.month !== month || b.amount <= 0) continue
    const used = (spent.get(b.category_id) ?? 0) / b.amount
    const label = name.get(b.category_id) ?? 'Kategori'
    if (used >= 1) tips.push({ id: `budget-over-${b.id}`, level: 'alert', title: `Budget ${label} terlampaui`, body: `Terpakai ${pct(used)} dari ${formatRupiah(b.amount)}.` })
    else if (used >= 0.8 && used > progress + 0.1)
      tips.push({ id: `budget-near-${b.id}`, level: 'warning', title: `Budget ${label} hampir habis`, body: `Sudah ${pct(used)} terpakai padahal bulan baru berjalan ${pct(progress)}.` })
  }
  return tips
}

export function investingPathTip(totalBalance: number, avgExpense: number, hasDebtSpending: boolean): Tip {
  const fundReady = avgExpense > 0 && totalBalance >= avgExpense * 3
  if (!fundReady)
    return { id: 'path-fund', level: 'info', title: 'Urutan prioritas: dana darurat dulu', body: 'Langkah umum: (1) dana darurat 3–6× pengeluaran → (2) lunasi utang berbunga tinggi (kartu kredit, paylater, pinjol) → (3) baru investasi rutin untuk tujuan jangka panjang.' }
  if (hasDebtSpending)
    return { id: 'path-debt', level: 'info', title: 'Langkah berikut: percepat pelunasan utang', body: 'Dana darurat sudah ada. Utang berbunga tinggi biasanya "rugi" lebih besar daripada imbal hasil investasi, jadi lunasi yang bunganya paling tinggi dulu.' }
  return { id: 'path-invest', level: 'info', title: 'Siap mulai investasi rutin', body: 'Mulai dari instrumen yang kamu pahami dan sesuai jangka waktu tujuan: pasar uang/deposito untuk < 1 tahun, obligasi/SBN untuk 1–3 tahun, saham/reksa dana saham untuk > 5 tahun. Pilih yang terdaftar & diawasi OJK, dan sebar (diversifikasi).' }
}

export function buildInsights(input: InsightInput): Tip[] {
  const month = input.month ?? monthStr()
  const today = new Date()
  const day = input.dayOfMonth ?? today.getDate()
  const dim = input.daysInMonth ?? new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const progress = Math.min(1, day / dim)
  const txs = alive(input.transactions)
  const cats = alive(input.categories)
  const cur = monthTotals(txs, month)
  const avg = averages(txs, month)
  // Use average history if available, otherwise current month so far.
  const baseIncome = avg.months ? avg.income : cur.income
  const baseExpense = avg.months ? avg.expense : cur.expense
  const debtCats = new Set(cats.filter((c) => /utang|cicilan|kredit|paylater|pinjam/i.test(c.name)).map((c) => c.id))
  const hasDebt = txs.some((t) => t.type === 'expense' && t.category_id && debtCats.has(t.category_id) && t.date >= lastMonths(3, month)[0])

  const tips: Tip[] = []
  if (!txs.length) {
    return [{ id: 'empty', level: 'info', title: 'Belum ada data', body: 'Catat pemasukan dan pengeluaran beberapa minggu dulu. Tips akan makin akurat seiring datamu bertambah.' }]
  }
  const sr = savingsRateTip(cur.income || baseIncome, cur.income ? cur.expense : baseExpense)
  if (sr) tips.push(sr)
  tips.push(...budgetTips(txs, cats, input.budgets, month, progress))
  tips.push(...overspendTips(txs, cats, month, progress))
  const r = rule503020Tip(txs, cats, month, cur.income)
  if (r) tips.push(r)
  const ef = emergencyFundTip(input.totalBalance, baseExpense)
  if (ef) tips.push(ef)
  tips.push(investingPathTip(input.totalBalance, baseExpense, hasDebt))
  return tips.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level])
}
