import { useState } from 'react'
import { useCategories } from '../../app/hooks'
import { IconCheck } from '../../components/icons'
import { Sheet } from '../../components/Sheet'
import { EmojiIcon, Group, InputRow, Row, Segmented, Toggle, cx } from '../../components/ui'
import { NOTE_COLORS, deleteRow, saveRow } from '../../lib/repo'
import type { Category, CategoryBucket, CategoryKind } from '../../lib/types'

/** Last full grapheme (keeps ZWJ / flag / skin-tone emoji intact). */
function lastGrapheme(text: string): string {
  const t = text.trim()
  if (!t) return ''
  if ('Segmenter' in Intl) {
    const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)]
    return parts[parts.length - 1]?.segment ?? ''
  }
  return [...t].slice(-2).join('')
}

const BUCKET_LABEL: Record<Exclude<CategoryBucket, 'income'>, string> = { needs: 'Kebutuhan', wants: 'Keinginan', savings: 'Tabungan & investasi' }

type Draft = Pick<Category, 'name' | 'kind' | 'bucket' | 'icon' | 'color' | 'hidden'> & { id?: string }

export function CategoriesPage() {
  const cats = useCategories()
  const [kind, setKind] = useState<CategoryKind>('expense')
  const [draft, setDraft] = useState<Draft | null>(null)

  async function save() {
    if (!draft || !draft.name.trim()) return
    await saveRow('categories', {
      ...draft,
      name: draft.name.trim().slice(0, 60),
      icon: lastGrapheme(draft.icon) || '📦',
      bucket: draft.kind === 'income' ? 'income' : draft.bucket === 'income' ? 'wants' : draft.bucket,
    })
    setDraft(null)
  }

  async function remove() {
    if (!draft?.id || !confirm(`Hapus kategori "${draft.name}"? Transaksi lama tetap ada, tapi tanpa kategori.`)) return
    await deleteRow('categories', draft.id)
    setDraft(null)
  }

  async function setActive(c: Category, on: boolean) {
    await saveRow('categories', { name: c.name, kind: c.kind, bucket: c.bucket, icon: c.icon, color: c.color, id: c.id, hidden: !on })
  }

  const list = cats.filter((c) => c.kind === kind)
  const activeCount = list.filter((c) => !c.hidden).length
  return (
    <>
      <div className="mb-6">
        <Segmented<CategoryKind> value={kind} onChange={setKind} options={[{ value: 'expense', label: 'Pengeluaran' }, { value: 'income', label: 'Pemasukan' }]} />
      </div>
      <Group
        footer={
          <>
            Matikan kategori yang jarang dipakai supaya tidak muncul saat mencatat. Transaksi lamanya tetap tersimpan.
            {kind === 'expense' && ' Kelompok kategori dipakai untuk menghitung porsi 50/30/20 di Tips Keuangan.'}
          </>
        }
      >
        {list.map((c) => {
          const on = !c.hidden
          return (
            <div key={c.id} className="flex items-center gap-3 pl-4">
              <button type="button" onClick={() => setDraft({ ...c })} className={cx('shrink-0 py-2', !on && 'opacity-40')} aria-label={`Ubah ${c.name}`}>
                <EmojiIcon icon={c.icon} color={c.color} name={c.name} />
              </button>
              <div className="row-body flex min-h-11 flex-1 items-center gap-3 py-1.5 pr-4">
                <button type="button" onClick={() => setDraft({ ...c })} className={cx('flex min-w-0 flex-1 items-center text-left', !on && 'text-label-2')}>
                  <span className="min-w-0">
                    <span className="block truncate">{c.name}</span>
                    {c.kind === 'expense' && <span className="block truncate text-[13px] text-label-2">{BUCKET_LABEL[c.bucket as keyof typeof BUCKET_LABEL]}</span>}
                  </span>
                </button>
                <Toggle
                  checked={on}
                  label={`${on ? 'Matikan' : 'Aktifkan'} ${c.name}`}
                  onChange={(v) => {
                    if (!v && activeCount <= 1) return alert('Sisakan minimal satu kategori aktif.')
                    void setActive(c, v)
                  }}
                />
              </div>
            </div>
          )
        })}
        <Row title="Tambah Kategori" tint onClick={() => setDraft({ name: '', kind, bucket: kind === 'income' ? 'income' : 'wants', icon: '📦', color: NOTE_COLORS[0], hidden: false })} />
      </Group>

      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? 'Ubah Kategori' : 'Kategori Baru'}
        action={
          <button onClick={save} disabled={!draft?.name.trim()} className="font-semibold text-tint disabled:text-label-3">
            Simpan
          </button>
        }
      >
        {draft && (
          <>
            <div className="mb-6 flex justify-center pt-2">
              <EmojiIcon icon={draft.icon} color={draft.color} name={draft.name || '?'} size={72} />
            </div>
            <Group>
              <InputRow label="Nama" placeholder="Nama kategori" required maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <InputRow label="Emoji" placeholder="Ketuk lalu pilih emoji" value={draft.icon === '•' ? '' : draft.icon} onChange={(e) => setDraft({ ...draft, icon: lastGrapheme(e.target.value) })} />
            </Group>
            {draft.kind === 'expense' && (
              <Group header="Termasuk">
                {(Object.keys(BUCKET_LABEL) as (keyof typeof BUCKET_LABEL)[]).map((b) => (
                  <Row key={b} title={BUCKET_LABEL[b]} value={draft.bucket === b ? <IconCheck width={20} height={20} className="text-tint" /> : undefined} onClick={() => setDraft({ ...draft, bucket: b })} />
                ))}
              </Group>
            )}
            <Group header="Warna">
              <div className="flex flex-wrap justify-between gap-2 px-4 py-3" role="radiogroup" aria-label="Warna">
                {NOTE_COLORS.map((c) => (
                  <button type="button" key={c} role="radio" aria-checked={draft.color === c} aria-label={`Warna ${c}`} onClick={() => setDraft({ ...draft, color: c })} className={cx('h-8 w-8 rounded-full', draft.color === c && 'ring-[3px] ring-label-3 ring-offset-2 ring-offset-card')} style={{ background: c }} />
                ))}
              </div>
            </Group>
            {draft.id && (
              <Group>
                <Row title="Hapus Kategori" destructive center onClick={remove} />
              </Group>
            )}
          </>
        )}
      </Sheet>
    </>
  )
}
