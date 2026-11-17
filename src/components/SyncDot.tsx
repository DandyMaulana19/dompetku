import type { SyncStatus } from '../sync/syncEngine'
import { cx } from './ui'

/** Text + dot colour for each sync state. Green = synced, orange = waiting, blue = in progress, grey = offline, red = needs attention. */
export function syncView(s: SyncStatus): { text: string; dot: string; pulse?: boolean } {
  switch (s.state) {
    case 'idle':
      return s.pending ? { text: `${s.pending} belum terkirim`, dot: 'bg-[#ff9500]' } : { text: 'Tersinkron', dot: 'bg-[#34c759]' }
    case 'syncing':
      return { text: 'Menyinkronkan…', dot: 'bg-[#007aff]', pulse: true }
    case 'offline':
      return { text: s.pending ? `Offline, ${s.pending} antre` : 'Offline', dot: 'bg-[#8e8e93]' }
    case 'error':
      return { text: 'Gagal sinkron', dot: 'bg-[#ff3b30]' }
    case 'signed-out':
      return { text: 'Perlu login ulang', dot: 'bg-[#ff3b30]' }
  }
}

export function SyncDot({ status, className }: { status: SyncStatus; className?: string }) {
  const v = syncView(status)
  return (
    <span className={cx('inline-flex items-center gap-1.5', className)}>
      <span aria-hidden className={cx('h-2 w-2 shrink-0 rounded-full', v.dot, v.pulse && 'animate-pulse')} />
      {v.text}
    </span>
  )
}
