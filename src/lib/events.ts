type Listener = () => void
const listeners = new Set<Listener>()

/** Fired after every local write so the sync engine can schedule a push. */
export function onLocalChange(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function emitLocalChange(): void {
  listeners.forEach((fn) => fn())
}
