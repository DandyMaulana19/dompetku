const fmt = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const plain = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

/** 1500000 -> "Rp 1.500.000" */
export function formatRupiah(n: number): string {
  return fmt.format(Math.round(n)).replace(/ /g, ' ')
}

/** Compact for charts: 1500000 -> "1,5 jt" */
export function formatCompact(n: number): string {
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace('.', ',').replace(',0', '')} M`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} jt`
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)} rb`
  return `${sign}${abs}`
}

/** Digits only -> integer rupiah. "1.500.000" -> 1500000. Invalid -> 0. */
export function parseRupiah(input: string): number {
  const digits = input.replace(/\D/g, '').slice(0, 15)
  return digits ? Number(digits) : 0
}

/** For the amount input: 1500000 -> "1.500.000" ('' for 0). */
export function formatInput(n: number): string {
  return n ? plain.format(n) : ''
}
