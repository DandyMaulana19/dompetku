import { format, parseISO } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

export const todayStr = () => format(new Date(), 'yyyy-MM-dd')
export const monthStr = (d: Date = new Date()) => format(d, 'yyyy-MM')
export const monthOf = (date: string) => date.slice(0, 7)
export const formatDay = (date: string) => format(parseISO(date), 'EEEE, d MMM yyyy', { locale: localeId })
export const formatShortDay = (date: string) => format(parseISO(date), 'd MMM', { locale: localeId })
/** Timestamp (ISO) in local time: "17 Nov 2026, 13.45". */
export const formatDateTime = (iso: string) => format(parseISO(iso), "d MMM yyyy, HH.mm", { locale: localeId })
/** Short timestamp for list rows: "17 Nov, 13.45". */
export const formatShortDateTime = (iso: string) => format(parseISO(iso), "d MMM, HH.mm", { locale: localeId })
/**
 * Compact timestamp relative to a reference day (YYYY-MM-DD): only the time when it falls on
 * that day, otherwise "25 Nov, 21.20".
 */
export function formatStampOn(iso: string, refDay: string): string {
  const d = parseISO(iso)
  return format(d, 'yyyy-MM-dd') === refDay ? format(d, 'HH.mm') : format(d, 'd MMM, HH.mm', { locale: localeId })
}

/** True when the row was edited after it was created (ignores sub-minute differences from saving). */
export const wasEdited = (createdAt: string, updatedAt: string) => Date.parse(updatedAt) - Date.parse(createdAt) > 60_000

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
