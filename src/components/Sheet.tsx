import { useEffect, type ReactNode } from 'react'

/** iOS page sheet: grabber, nav row (Batal · title · action), grouped background. */
export function Sheet({ open, onClose, title, children, action }: { open: boolean; onClose: () => void; title: string; children: ReactNode; action?: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="pb-safe max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[12px] bg-bg">
        <div className="material sticky top-0 z-10">
          <div className="mx-auto mt-1.5 h-[5px] w-9 rounded-full bg-label-3" />
          <div className="grid h-12 grid-cols-[1fr_auto_1fr] items-center px-4">
            <button type="button" onClick={onClose} className="justify-self-start text-tint">
              Batal
            </button>
            <h2 className="truncate font-semibold">{title}</h2>
            <div className="justify-self-end">{action}</div>
          </div>
        </div>
        <div className="px-4 pt-4 pb-6">{children}</div>
      </div>
    </div>
  )
}
