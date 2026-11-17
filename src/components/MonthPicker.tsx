import { formatMonth, monthStr, shiftMonth } from '../lib/dates'
import { IconChevronLeft, IconChevronRight } from './icons'

export function MonthPicker({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  const isCurrent = value >= monthStr()
  return (
    <div className="mb-4 flex items-center justify-between">
      <button aria-label="Bulan sebelumnya" className="flex h-11 w-11 items-center justify-center text-tint" onClick={() => onChange(shiftMonth(value, -1))}>
        <IconChevronLeft width={22} height={22} />
      </button>
      <span className="font-semibold capitalize">{formatMonth(value)}</span>
      <button aria-label="Bulan berikutnya" disabled={isCurrent} className="flex h-11 w-11 items-center justify-center text-tint disabled:text-label-3" onClick={() => onChange(shiftMonth(value, 1))}>
        <IconChevronRight width={18} height={18} />
      </button>
    </div>
  )
}
