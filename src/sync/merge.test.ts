import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../lib/db'
import type { Wallet } from '../lib/types'
import { decideMerge, mergeRows } from './merge'

const row = (p: Partial<Wallet>): Wallet => ({
  id: '00000000-0000-4000-8000-000000000001',
  user_id: 'u1',
  created_at: '2026-11-01T00:00:00.000Z',
  updated_at: '2026-11-01T00:00:00.000Z',
  deleted_at: null,
  name: 'BCA',
  type: 'bank',
  initial_balance: 0,
  color: '#000',
  archived: false,
  ...p,
})

describe('decideMerge (last-write-wins)', () => {
  it('inserts unknown rows, skips unknown tombstones', () => {
    expect(decideMerge(undefined, row({}))).toBe('insert')
    expect(decideMerge(undefined, row({ deleted_at: '2026-11-02T00:00:00Z' }))).toBe('skip')
  })
  it('newer wins, older or equal is skipped', () => {
    const local = row({ updated_at: '2026-11-05T00:00:00.000Z' })
    expect(decideMerge(local, row({ updated_at: '2026-11-06T00:00:00.000Z' }))).toBe('update')
    expect(decideMerge(local, row({ updated_at: '2026-11-04T00:00:00.000Z' }))).toBe('skip')
    expect(decideMerge(local, row({ updated_at: '2026-11-05T00:00:00.000Z' }))).toBe('skip')
  })
  it('compares timestamps, not strings (server uses +00:00 and microseconds)', () => {
    const local = row({ updated_at: '2026-11-05T10:00:00.000Z' })
    expect(decideMerge(local, row({ updated_at: '2026-11-05T10:00:00.5+00:00' }))).toBe('update')
    expect(decideMerge(local, row({ updated_at: '2026-11-05T11:00:00+02:00' }))).toBe('skip')
  })
  it('newer tombstone deletes', () => {
    expect(decideMerge(row({}), row({ updated_at: '2026-11-02T00:00:00Z', deleted_at: '2026-11-02T00:00:00Z' }))).toBe('delete')
  })
})

describe('mergeRows', () => {
  beforeEach(async () => {
    await db.wallets.clear()
  })

  it('import is idempotent and marks rows dirty for the current user', async () => {
    const incoming = [row({ user_id: 'someone-else' })]
    const first = await mergeRows('wallets', incoming, { source: 'import', userId: 'u1' })
    const second = await mergeRows('wallets', incoming, { source: 'import', userId: 'u1' })
    expect(first.insert).toBe(1)
    expect(second.skip).toBe(1)
    const saved = await db.wallets.toArray()
    expect(saved).toHaveLength(1)
    expect(saved[0]._dirty).toBe(1)
    expect(saved[0].user_id).toBe('u1')
  })

  it('dry run does not write', async () => {
    const s = await mergeRows('wallets', [row({})], { source: 'import', userId: 'u1', dryRun: true })
    expect(s.insert).toBe(1)
    expect(await db.wallets.count()).toBe(0)
  })

  it('remote pull does not overwrite a newer unsynced local edit', async () => {
    await db.wallets.put({ ...row({ name: 'Lokal baru', updated_at: '2026-11-10T00:00:00.000Z' }), _dirty: 1 })
    await mergeRows('wallets', [row({ name: 'Server lama', updated_at: '2026-11-09T00:00:00.000Z', server_updated_at: '2026-11-09T00:00:01Z' })], { source: 'remote', userId: 'u1' })
    const w = await db.wallets.get(row({}).id)
    expect(w?.name).toBe('Lokal baru')
    expect(w?._dirty).toBe(1)
  })

  it('remote pull applies newer server version as clean', async () => {
    await db.wallets.put({ ...row({ name: 'Lama' }), _dirty: 0 })
    await mergeRows('wallets', [row({ name: 'Baru', updated_at: '2026-11-03T00:00:00.000Z', server_updated_at: '2026-11-03T00:00:01Z' })], { source: 'remote', userId: 'u1' })
    const w = await db.wallets.get(row({}).id)
    expect(w?.name).toBe('Baru')
    expect(w?._dirty).toBe(0)
  })
})
