import { useMemo, useState } from 'react'
import { useTransactions, useWallets } from '../../app/hooks'
import { IconBank, IconCash, IconPhone } from '../../components/icons'
import { Sheet } from '../../components/Sheet'
import { AmountInput, Card, Group, InputRow, Row, Segmented, Tile, cx, rp } from '../../components/ui'
import { computeBalances, totalBalance } from '../../lib/balance'
import { NOTE_COLORS, deleteRow, saveRow } from '../../lib/repo'
import type { Wallet, WalletType } from '../../lib/types'

const TYPE_LABEL: Record<WalletType, string> = { cash: 'Tunai', bank: 'Bank', ewallet: 'E-wallet' }

export function WalletTile({ wallet, size = 29 }: { wallet: Pick<Wallet, 'type' | 'color'>; size?: number }) {
  const s = Math.round(size * 0.62)
  const Icon = wallet.type === 'bank' ? IconBank : wallet.type === 'ewallet' ? IconPhone : IconCash
  return (
    <Tile color={wallet.color} size={size}>
      <Icon width={s} height={s} />
    </Tile>
  )
}

type Draft = Pick<Wallet, 'name' | 'type' | 'initial_balance' | 'color' | 'archived'> & { id?: string }
const blank = (): Draft => ({ name: '', type: 'bank', initial_balance: 0, color: NOTE_COLORS[1], archived: false })

export function WalletsPage() {
  const wallets = useWallets()
  const txs = useTransactions()
  const balances = useMemo(() => computeBalances(wallets, txs), [wallets, txs])
  const total = useMemo(() => totalBalance(wallets, txs), [wallets, txs])
  const [draft, setDraft] = useState<Draft | null>(null)

  async function save() {
    if (!draft || !draft.name.trim()) return
    await saveRow('wallets', { ...draft, name: draft.name.trim().slice(0, 60) })
    setDraft(null)
  }

  async function remove() {
    if (!draft?.id) return
    const used = txs.some((t) => t.wallet_id === draft.id || t.to_wallet_id === draft.id)
    if (used) {
      if (!confirm('Dompet ini punya transaksi. Arsipkan saja? Transaksinya tetap tersimpan, dompetnya disembunyikan.')) return
      await saveRow('wallets', { ...draft, archived: true })
    } else {
      if (!confirm(`Hapus dompet "${draft.name}"?`)) return
      await deleteRow('wallets', draft.id)
    }
    setDraft(null)
  }

  const active = wallets.filter((w) => !w.archived)
  const archived = wallets.filter((w) => w.archived)
  const row = (w: Wallet) => {
    const b = balances.get(w.id) ?? 0
    return <Row key={w.id} leading={<WalletTile wallet={w} />} title={w.name} subtitle={TYPE_LABEL[w.type]} value={<span className={cx('num', b < 0 ? 'text-red' : 'text-label')}>{rp(b)}</span>} chevron onClick={() => setDraft({ ...w })} />
  }

  return (
    <>
      <Card className="mb-8 px-4 py-3.5">
        <p className="text-[15px] text-label-2">Total saldo aktif</p>
        <p className={cx('num mt-0.5 text-[28px] font-semibold tracking-tight', total < 0 && 'text-red')}>{rp(total)}</p>
      </Card>
      <Group>
        {active.map(row)}
        <Row title="Tambah Dompet" tint onClick={() => setDraft(blank())} />
      </Group>
      {archived.length > 0 && <Group header="Diarsipkan">{archived.map(row)}</Group>}

      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? 'Ubah Dompet' : 'Dompet Baru'}
        action={
          <button onClick={save} disabled={!draft?.name.trim()} className="font-semibold text-tint disabled:text-label-3">
            Simpan
          </button>
        }
      >
        {draft && (
          <>
            <div className="mb-6 flex justify-center pt-2">
              <WalletTile wallet={draft} size={72} />
            </div>
            <Group>
              <InputRow label="Nama" placeholder="BCA, GoPay, Dompet" required maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Group>
            <div className="mb-8">
              <Segmented<WalletType> value={draft.type} onChange={(type) => setDraft({ ...draft, type })} options={(Object.keys(TYPE_LABEL) as WalletType[]).map((v) => ({ value: v, label: TYPE_LABEL[v] }))} />
            </div>
            <Group header="Saldo awal" footer="Saldo saat mulai dicatat di app. Saldo berjalan dihitung otomatis dari transaksi.">
              <AmountInput value={draft.initial_balance} onChange={(initial_balance) => setDraft({ ...draft, initial_balance })} label="Saldo awal" />
            </Group>
            <Group header="Warna">
              <div className="flex flex-wrap justify-between gap-2 px-4 py-3" role="radiogroup" aria-label="Warna">
                {NOTE_COLORS.map((c) => (
                  <button type="button" key={c} role="radio" aria-checked={draft.color === c} aria-label={`Warna ${c}`} onClick={() => setDraft({ ...draft, color: c })} className={cx('h-8 w-8 rounded-full', draft.color === c && 'ring-[3px] ring-label-3 ring-offset-2 ring-offset-card')} style={{ background: c }} />
                ))}
              </div>
            </Group>
            {draft.id && (
              <Group>
                <label className="flex min-h-11 items-center justify-between px-4">
                  <span>Arsipkan</span>
                  <input type="checkbox" className="h-6 w-6 accent-[var(--green)]" checked={draft.archived} onChange={(e) => setDraft({ ...draft, archived: e.target.checked })} />
                </label>
              </Group>
            )}
            {draft.id && (
              <Group>
                <Row title="Hapus Dompet" destructive center onClick={remove} />
              </Group>
            )}
          </>
        )}
      </Sheet>
    </>
  )
}
