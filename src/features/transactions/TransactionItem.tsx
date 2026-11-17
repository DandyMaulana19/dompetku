import { IconTransfer } from '../../components/icons'
import { Amount, Monogram, Row, Tile } from '../../components/ui'
import type { Category, Transaction, Wallet } from '../../lib/types'

export function TransactionItem({ t, cats, wallets }: { t: Transaction; cats: Map<string, Category>; wallets: Map<string, Wallet> }) {
  const cat = t.category_id ? cats.get(t.category_id) : undefined
  const from = wallets.get(t.wallet_id)?.name ?? 'Dompet terhapus'
  const isTransfer = t.type === 'transfer'
  const to = t.to_wallet_id ? (wallets.get(t.to_wallet_id)?.name ?? 'Dompet terhapus') : ''
  return (
    <Row
      to={`/transactions/${t.id}`}
      leading={
        isTransfer ? (
          <Tile color="#8e8e93" size={36}>
            <IconTransfer width={20} height={20} />
          </Tile>
        ) : (
          <Monogram color={cat?.color ?? '#8e8e93'} name={cat?.name ?? '?'} />
        )
      }
      title={isTransfer ? `${from} → ${to}` : (cat?.name ?? 'Tanpa kategori')}
      subtitle={isTransfer ? t.note || 'Transfer antar dompet' : t.note ? `${from}, ${t.note}` : from}
      value={<Amount value={t.amount} type={t.type} />}
    />
  )
}
