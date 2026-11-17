import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { IconChart, IconEllipsis, IconHome, IconList, IconPlusCircle } from '../components/icons'
import { SyncDot } from '../components/SyncDot'
import { cx } from '../components/ui'
import { seedDefaults } from '../lib/repo'
import { startAutoSync, syncNow } from '../sync/syncEngine'
import { useSyncStatus } from './hooks'

function SyncStatus() {
  const s = useSyncStatus()
  return (
    <button onClick={() => void syncNow()} title={s.error ?? 'Sinkronkan sekarang'} className="min-h-11 text-[13px] text-label-2">
      <SyncDot status={s} />
    </button>
  )
}

function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  if (!needRefresh) return null
  return (
    <div className="fixed inset-x-4 bottom-[96px] z-50 mx-auto flex max-w-md items-center gap-3 rounded-[14px] bg-card px-4 py-3 text-[15px] shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
      <span className="flex-1">Versi baru tersedia</span>
      <button className="text-label-2" onClick={() => setNeedRefresh(false)}>
        Nanti
      </button>
      <button className="font-semibold text-tint" onClick={() => void updateServiceWorker(true)}>
        Perbarui
      </button>
    </div>
  )
}

const titles: Record<string, string> = {
  '/': 'Dompetku',
  '/transactions': 'Riwayat',
  '/budgets': 'Budget',
  '/menu': 'Lainnya',
  '/wallets': 'Dompet',
  '/categories': 'Kategori',
  '/insights': 'Tips Keuangan',
  '/settings': 'Data & Akun',
}
const subPages = ['/wallets', '/categories', '/insights', '/settings']

export function Layout() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    // Pull first (so another device's defaults/tombstones arrive), then seed if still empty.
    let stop: (() => void) | null = null
    let cancelled = false
    void syncNow()
      .then(seedDefaults)
      .catch(() => {})
      .finally(() => {
        if (!cancelled) stop = startAutoSync()
      })
    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // The transaction form draws its own modal-style nav bar.
  const isForm = pathname.startsWith('/transactions/')
  if (isForm) {
    return (
      <div className="mx-auto min-h-dvh max-w-md">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </div>
    )
  }

  const title = titles[pathname] ?? ''
  const isSub = subPages.includes(pathname)

  return (
    <div className="mx-auto min-h-dvh max-w-md">
      {/* Navigation bar: small title fades in once the large title scrolls away. */}
      <header className={cx('pt-safe sticky top-0 z-30 transition-colors', scrolled ? 'material shadow-[0_0.5px_0_var(--sep)]' : 'bg-bg')}>
        <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center px-4">
          <div className="justify-self-start">
            {isSub && (
              <NavLink to="/menu" className="-ml-1.5 flex min-h-11 items-center text-tint">
                <svg width="13" height="21" viewBox="0 0 13 21" fill="none" aria-hidden className="mr-1.5">
                  <path d="M11 2 3 10.5 11 19" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Lainnya
              </NavLink>
            )}
          </div>
          <span className={cx('font-semibold transition-opacity', scrolled ? 'opacity-100' : 'opacity-0')}>{title}</span>
          <div className="justify-self-end">
            <SyncStatus />
          </div>
        </div>
      </header>
      <main className="px-4 pb-32">
        <h1 className="mb-4 pt-1 text-[34px] leading-[41px] font-bold tracking-[0.01em]">{title}</h1>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>

      <nav className="material pb-safe fixed inset-x-0 bottom-0 z-40 shadow-[0_-0.5px_0_var(--sep)]">
        <div className="mx-auto grid h-[52px] max-w-md grid-cols-5">
          <Tab to="/" label="Beranda" end Icon={IconHome} />
          <Tab to="/transactions" label="Riwayat" Icon={IconList} />
          <NavLink to="/transactions/new" aria-label="Catat transaksi" className="flex flex-col items-center justify-center text-tint active:opacity-60">
            <IconPlusCircle width={34} height={34} />
          </NavLink>
          <Tab to="/budgets" label="Budget" Icon={IconChart} />
          <Tab to="/menu" label="Lainnya" Icon={IconEllipsis} match={['/menu', ...subPages]} />
        </div>
      </nav>
      <UpdatePrompt />
    </div>
  )
}

function Tab({ to, label, Icon, end, match }: { to: string; label: string; Icon: typeof IconHome; end?: boolean; match?: string[] }) {
  const { pathname } = useLocation()
  return (
    <NavLink to={to} end={end} className={({ isActive }) => cx('flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium', isActive || match?.includes(pathname) ? 'text-tint' : 'text-[#999999]')}>
      <Icon width={25} height={25} />
      {label}
    </NavLink>
  )
}
