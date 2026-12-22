import { expect, test } from 'vitest'
import { waitingSuspenseAllowance } from '../scripts/compatibility-size-budget.mjs'
const base = '66b84cdeb811021216267ce00d6789a1ec8ff541'
const hash = '1c8a8045239b87496a37ae2690881cd9fcbc4eacb75c18e237019465bfe6ee65'
test('waiting Suspense approval applies only to exact inputs and measured rows', () => {
  const row = { profile: 'default', entry: 'client-total', target: 'react18' }
  expect(waitingSuspenseAllowance(base, row, 'min', hash)).toBe(93)
  expect(waitingSuspenseAllowance(base, row, 'gzip', hash)).toBe(31)
  expect(waitingSuspenseAllowance(base, row, 'brotli', hash)).toBe(85)
  expect(waitingSuspenseAllowance(base, { ...row, target: 'react19' }, 'brotli', hash)).toBe(0)
  expect(waitingSuspenseAllowance(base, { ...row, profile: 'nano' }, 'gzip', hash)).toBe(6)
  expect(waitingSuspenseAllowance(base, { ...row, entry: 'server/index' }, 'min', hash)).toBe(0)
  expect(waitingSuspenseAllowance(base, row, 'constructor', hash)).toBe(0)
  expect(waitingSuspenseAllowance('other', row, 'min', hash)).toBe(0)
  expect(waitingSuspenseAllowance(base, row, 'min', 'changed')).toBe(0)
  expect(waitingSuspenseAllowance(base, row, 'min', undefined)).toBe(0)
})
