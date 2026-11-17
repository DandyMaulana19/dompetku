import { useAuth } from '../../app/auth'
import { IconBulb, IconGear, IconTag, IconWallet } from '../../components/icons'
import { Group, Row, Tile } from '../../components/ui'

export function MenuPage() {
  const { user } = useAuth()
  return (
    <>
      <Group>
        <Row
          to="/settings"
          leading={
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#8e8e93] text-[20px] font-semibold text-white">{(user?.email[0] ?? '?').toUpperCase()}</span>
          }
          title={<span className="text-[19px] font-semibold">{user?.email.split('@')[0]}</span>}
          subtitle="Akun, sinkron & backup"
          chevron
        />
      </Group>
      <Group>
        <Row
          to="/insights"
          leading={
            <Tile color="#ff9500">
              <IconBulb width={18} height={18} />
            </Tile>
          }
          title="Tips Keuangan"
          chevron
        />
      </Group>
      <Group>
        <Row
          to="/wallets"
          leading={
            <Tile color="#34c759">
              <IconWallet width={18} height={18} />
            </Tile>
          }
          title="Dompet"
          chevron
        />
        <Row
          to="/categories"
          leading={
            <Tile color="#5856d6">
              <IconTag width={18} height={18} />
            </Tile>
          }
          title="Kategori"
          chevron
        />
        <Row
          to="/settings"
          leading={
            <Tile color="#8e8e93">
              <IconGear width={18} height={18} />
            </Tile>
          }
          title="Data & Akun"
          chevron
        />
      </Group>
    </>
  )
}
