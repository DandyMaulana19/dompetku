import { format } from 'date-fns'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../app/auth'
import { useSyncStatus } from '../../app/hooks'
import { SyncDot } from '../../components/SyncDot'
import { Group, Row } from '../../components/ui'
import { applyImport, buildBackup, buildTransactionsCsv, downloadFile, parseBackup, previewImport, type Backup, type ImportPreview } from '../../sync/backup'
import { countPending, syncNow } from '../../sync/syncEngine'

const TABLE_LABEL = { wallets: 'Dompet', categories: 'Kategori', transactions: 'Transaksi', budgets: 'Budget' }

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const sync = useSyncStatus()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ backup: Backup; preview: ImportPreview } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [storage, setStorage] = useState<{ usage: number; quota: number; persisted: boolean } | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const est = await navigator.storage?.estimate?.()
        const persisted = (await navigator.storage?.persisted?.()) ?? false
        if (est) setStorage({ usage: est.usage ?? 0, quota: est.quota ?? 0, persisted })
      } catch {
        /* unsupported */
      }
    })()
  }, [])

  const stamp = () => format(new Date(), 'yyyyMMdd-HHmm')

  async function exportJson() {
    downloadFile(`dompetku-backup-${stamp()}.json`, JSON.stringify(await buildBackup(), null, 2), 'application/json')
  }
  async function exportCsv() {
    downloadFile(`dompetku-transaksi-${stamp()}.csv`, await buildTransactionsCsv(), 'text/csv;charset=utf-8')
  }
  async function pickFile(file: File | undefined) {
    setMsg(null)
    if (!file) return
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('File terlalu besar (maks 20 MB).')
      const backup = parseBackup(await file.text())
      setPending({ backup, preview: await previewImport(backup) })
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Gagal membaca file')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }
  async function confirmImport() {
    if (!pending) return
    await applyImport(pending.backup)
    setPending(null)
    setMsg('Import selesai. Perubahan dikirim ke cloud saat online.')
  }
  async function logout() {
    const n = await countPending()
    const warn = n > 0 ? `Ada ${n} perubahan yang BELUM tersinkron dan akan hilang dari device ini. ` : ''
    if (!confirm(`${warn}Keluar dan hapus data lokal di device ini? Data yang sudah tersinkron tetap aman di cloud.`)) return
    await signOut()
  }

  const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`


  return (
    <>
      <Group header="Akun">
        <Row title="Email" value={<span className="break-all">{user?.email}</span>} />
      </Group>

      <Group
        header="Sinkronisasi"
        footer={
          <>
            {sync.state === 'offline' ? 'Catatan disimpan di perangkat dan dikirim otomatis saat online. ' : ''}
            {sync.lastSyncedAt && `Terakhir sinkron ${format(new Date(sync.lastSyncedAt), 'dd/MM/yyyy HH:mm')}.`}
            {sync.error && <span className="mt-1 block text-red">{sync.error}</span>}
          </>
        }
      >
        <Row title="Status" value={<SyncDot status={sync} />} />
        <Row title={sync.state === 'syncing' ? 'Menyinkronkan…' : 'Sinkronkan Sekarang'} tint onClick={() => void syncNow()} />
      </Group>

      <Group header="Backup" footer="JSON berisi semua catatan dan bisa di-import lagi; data yang sama digabung dan versi terbaru yang dipakai. CSV untuk dibuka di Excel atau Google Sheets.">
        <Row title="Ekspor JSON" tint onClick={exportJson} />
        <Row title="Ekspor CSV" tint onClick={exportCsv} />
        <Row title="Impor dari JSON…" tint onClick={() => fileRef.current?.click()} />
      </Group>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void pickFile(e.target.files?.[0])} />
      {msg && <p className="-mt-5 mb-8 px-4 text-[13px] text-label-2">{msg}</p>}

      {pending && (
        <Group header="Pratinjau impor" footer="Tidak ada yang berubah sampai kamu menekan Gabungkan.">
          {(Object.keys(TABLE_LABEL) as (keyof typeof TABLE_LABEL)[]).map((t) => (
            <Row key={t} title={TABLE_LABEL[t]} value={<span className="num text-[15px]">+{pending.preview[t].insert} baru, {pending.preview[t].update} diubah, {pending.preview[t].delete} dihapus</span>} />
          ))}
          <Row title="Gabungkan" tint onClick={confirmImport} />
          <Row title="Batal" onClick={() => setPending(null)} />
        </Group>
      )}

      {storage && (
        <Group header="Penyimpanan perangkat" footer={storage.persisted ? 'Browser tidak akan menghapus data ini secara otomatis.' : 'Browser masih boleh menghapus data ini jika memori penuh. Pasang app ke Layar Utama agar lebih aman.'}>
          <Row title="Terpakai" value={<span className="num">{mb(storage.usage)} dari ±{mb(storage.quota)}</span>} />
        </Group>
      )}

      <Group>
        <Row title="Keluar" destructive center onClick={logout} />
      </Group>
    </>
  )
}
