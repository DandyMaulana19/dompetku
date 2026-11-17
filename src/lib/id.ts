export function newId(): string {
  return crypto.randomUUID()
}

/**
 * Deterministic UUID (v5-style layout) from a string key, so that two offline devices
 * creating "the same" record (default category, budget for a category+month) produce
 * the same id and merge instead of duplicating.
 */
export async function stableId(key: string): Promise<string> {
  const data = new TextEncoder().encode(key)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data)).slice(0, 16)
  hash[6] = (hash[6] & 0x0f) | 0x50
  hash[8] = (hash[8] & 0x3f) | 0x80
  const hex = Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function nowIso(): string {
  return new Date().toISOString()
}
