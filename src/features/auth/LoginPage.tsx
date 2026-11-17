import { useState, type FormEvent } from 'react'
import { useOnline } from '../../app/hooks'
import { useAuth } from '../../app/auth'
import { Button, Group } from '../../components/ui'

export function LoginPage() {
  const { signIn } = useAuth()
  const online = useOnline()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal login')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pt-safe mx-auto flex min-h-dvh max-w-md flex-col px-4">
      <div className="flex flex-1 flex-col justify-center py-10">
        <img src="/pwa-192.png" alt="" className="mx-auto h-[76px] w-[76px] rounded-[17px]" />
        <h1 className="mt-5 text-center text-[28px] font-bold">Dompetku</h1>
        <p className="mx-auto mt-1 max-w-[30ch] text-center text-[15px] leading-snug text-label-2">Catat pengeluaran di mana saja, bahkan saat mode pesawat.</p>

        <form onSubmit={submit} className="mt-8">
          <Group footer={!online ? 'Kamu sedang offline. Login pertama butuh internet; setelah itu app bisa dipakai tanpa sinyal.' : undefined}>
            <label className="flex items-center pl-4">
              <span className="row-body flex flex-1 pr-4">
                <input type="email" aria-label="Email" placeholder="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-11 w-full bg-transparent py-2.5 outline-none placeholder:text-label-3" />
              </span>
            </label>
            <label className="flex items-center pl-4">
              <span className="row-body flex flex-1 pr-4">
                <input type="password" aria-label="Password" placeholder="Password" autoComplete="current-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-11 w-full bg-transparent py-2.5 outline-none placeholder:text-label-3" />
              </span>
            </label>
          </Group>
          {error && <p className="-mt-5 mb-6 px-4 text-[13px] text-red">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy || !online}>
            {busy ? 'Masuk…' : 'Masuk'}
          </Button>
        </form>
      </div>
      <p className="pb-8 text-center text-[13px] text-label-2">Akun dibuat lewat dashboard Supabase.</p>
    </div>
  )
}
