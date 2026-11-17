import { format, parseISO } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

export const todayStr = () => format(new Date(), 'yyyy-MM-dd')
export const monthStr = (d: Date = new Date()) => format(d, 'yyyy-MM')
export const monthOf = (date: string) => date.slice(0, 7)
export const formatDay = (date: string) => format(parseISO(date), 'EEEE, d MMM yyyy', { locale: localeId })
export const formatShortDay = (date: string) => format(parseISO(date), 'd MMM', { locale: localeId })
export const formatMonth = (month: string) => format(parseISO(`${month}-01`), 'MMMM yyyy', { locale: localeId })

/** Last n months as YYYY-MM, oldest first, ending with `end`. */
export function lastMonths(n: number, end: string = monthStr()): string[] {
  const [y, m] = end.split('-').map(Number)
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1)
    out.push(format(d, 'yyyy-MM'))
  }
  return out
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  return format(new Date(y, m - 1 + delta, 1), 'yyyy-MM')
}
