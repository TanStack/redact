import { expect, test } from 'vitest'
import { staleContextAllowance } from '../scripts/compatibility-size-budget.mjs'
const base = '61ad375ce3458979308861d2af70262a78da2b0b'
const hash = '4a9ec756c3b4b5d278cdace1852087e8971b8a4c0089cf988a4a199def25f62c'
test('stale context reader approval applies only to exact inputs and measured rows', () => {
  const row = { profile: 'default', entry: 'client-total', target: 'react19' }
  expect(staleContextAllowance(base, row, 'min', hash)).toBe(48)
  expect(staleContextAllowance(base, row, 'gzip', hash)).toBe(24)
  expect(staleContextAllowance(base, row, 'brotli', hash)).toBe(42)
  expect(staleContextAllowance(base, { ...row, profile: 'full', target: 'react18' }, 'gzip', hash)).toBe(0)
  expect(staleContextAllowance(base, { ...row, profile: 'nano' }, 'min', hash)).toBe(0)
  expect(staleContextAllowance(base, { ...row, entry: 'server/index' }, 'min', hash)).toBe(0)
  expect(staleContextAllowance(base, row, 'constructor', hash)).toBe(0)
  expect(staleContextAllowance('other', row, 'min', hash)).toBe(0)
  expect(staleContextAllowance(base, row, 'min', 'changed')).toBe(0)
  expect(staleContextAllowance(base, row, 'min', undefined)).toBe(0)
})
