import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'

// Measured store/hydration correctness costs approved against this exact base.
// Other bases, entries and metrics retain the zero-growth requirement.
const approvedBase = '89f2bfc58135fdf5fcb29af4c346680e0eda2763'
const allowances = {
  "full:dom/client:react19": {
    "brotli": 12
  },
  "full:server/index:react19": {
    "gzip": 6
  },
  "full:server/index:react18": {
    "gzip": 6,
    "brotli": 11
  },
  "default:server/index:react19": {
    "gzip": 6
  },
  "default:server/index:react18": {
    "gzip": 6,
    "brotli": 11
  },
  "nano:dom/index:react19": {
    "brotli": 9
  },
  "nano:server/index:react19": {
    "gzip": 6
  },
  "nano:server/index:react18": {
    "gzip": 6,
    "brotli": 11
  },
  "nano:client-total:react19": {
    "brotli": 47
  },
  "nano:client-total:react18": {
    "gzip": 1,
    "brotli": 11
  }
}

// Approved 2026-11-01 for the streamed-hydration split only. Pin both the
// comparison base and all build/runtime inputs so another patch cannot reuse it.
// The second base only adds the independent SSR change from #123; the affected
// client inputs and approved row limits are identical.
const hydrationSplitBases = {
  "37c051c92cb2cda0f5b609aa29745c164e258d72": "a59621ef86788ef6af20a7b687e7c2368ca4aecaae40c2ff9f7ef3ff21b98334",
  "82da568053c186552325a12fdd48a1fb32e27dc1": "acc5edd9e6e466a55b875a06a0e19e1afc7ccb091bac461e638009ff0d1f2712"
}
const hydrationSplitInputs = [
  "packages/redact/src",
  "packages/redact/package.json",
  "scripts/build.mjs",
  "scripts/measure-size.mjs",
  "scripts/test-react-compatibility-size.mjs",
  "pnpm-lock.yaml",
  ".nvmrc",
  ".changeset/strip-streamed-hydration.md"
]
const hydrationSplitAllowances = {
  "full:dom/client:react19": {
    "brotli": 82
  },
  "full:dom/client:react18": {
    "brotli": 4
  },
  "full:client-total:react19": {
    "gzip": 1
  },
  "full:client-total:react18": {
    "brotli": 42
  },
  "default:dom/client:react19": {
    "brotli": 26
  },
  "default:dom/client:react18": {
    "brotli": 27
  },
  "default:client-total:react19": {
    "gzip": 1
  },
  "default:client-total:react18": {
    "gzip": 2,
    "brotli": 20
  }
}
function fingerprintInputs(inputs, root) {
  try {
    const files = []
    function collect(file) {
      const url = new URL(file, root)
      if (statSync(url).isDirectory()) for (const name of readdirSync(url)) collect(file + '/' + name)
      else files.push(file)
    }
    for (const file of inputs) collect(file)
    const hashes = files.sort().map(file => [file,
      createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex')])
    return createHash('sha256').update(JSON.stringify(hashes)).digest('hex')
  } catch {
    return undefined
  }
}
export function hydrationSplitFingerprint(root = new URL('../', import.meta.url)) {
  return fingerprintInputs(hydrationSplitInputs, root)
}

// Pure approval lookup, kept separate from reading the current checkout so the
// historical approval remains testable after versioning consumes its Changeset.
export function hydrationSplitAllowance(base, row, metric, fingerprint) {
  const expected = hydrationSplitBases[base]
  if (typeof expected === 'string' && fingerprint === expected) {
    const value = hydrationSplitAllowances[`${row.profile}:${row.entry}:${row.target}`]?.[metric]
    return typeof value === 'number' ? value : 0
  }
  return 0
}

// Approved 2026-11-02 for PR109 recovery only. Pin the exact comparison
// base and runtime/build inputs; other patches, bases and rows get no allowance.
const recoveryApproval = {
  base: '70d534b44f9baa50628cd41373b5f66d634d714f',
  fingerprint: '5452053436021e318f5b7245c6fc19b00441a9ea0a5092da251eb8a561339e73',
  rows: {
  "full:dom/index:react19": {
    "min": 30,
    "gzip": 59,
    "brotli": 34
  },
  "full:dom/index:react18": {
    "min": 30,
    "gzip": 61
  },
  "full:dom/client:react19": {
    "min": 37,
    "gzip": 67
  },
  "full:dom/client:react18": {
    "min": 37,
    "gzip": 68,
    "brotli": 99
  },
  "full:client-total:react19": {
    "min": 36,
    "gzip": 80,
    "brotli": 41
  },
  "full:client-total:react18": {
    "min": 36,
    "gzip": 66,
    "brotli": 39
  },
  "default:dom/index:react19": {
    "min": 23,
    "gzip": 51,
    "brotli": 32
  },
  "default:dom/index:react18": {
    "min": 23,
    "gzip": 52,
    "brotli": 53
  },
  "default:dom/client:react19": {
    "min": 28,
    "gzip": 76,
    "brotli": 43
  },
  "default:dom/client:react18": {
    "min": 28,
    "gzip": 74,
    "brotli": 15
  },
  "default:client-total:react19": {
    "min": 26,
    "gzip": 66,
    "brotli": 61
  },
  "default:client-total:react18": {
    "min": 26,
    "gzip": 58,
    "brotli": 74
  },
  "nano:dom/index:react19": {
    "min": 150,
    "gzip": 52,
    "brotli": 56
  },
  "nano:dom/index:react18": {
    "min": 150,
    "gzip": 54,
    "brotli": 61
  },
  "nano:dom/client:react19": {
    "min": 150,
    "gzip": 56,
    "brotli": 55
  },
  "nano:dom/client:react18": {
    "min": 150,
    "gzip": 57,
    "brotli": 55
  },
  "nano:client-total:react19": {
    "min": 150,
    "gzip": 56,
    "brotli": 46
  },
  "nano:client-total:react18": {
    "min": 150,
    "gzip": 59,
    "brotli": 57
  }
}
}

const recoveryInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/error-boundary-recovery.md'
]
export function recoveryFingerprint(root = new URL('../', import.meta.url)) {
  return fingerprintInputs(recoveryInputs, root)
}
export function recoveryAllowance(base, row, metric, fingerprint) {
  if (base !== recoveryApproval.base || fingerprint !== recoveryApproval.fingerprint)
    return 0
  const value = recoveryApproval.rows[`${row.profile}:${row.entry}:${row.target}`]?.[metric]
  return typeof value === 'number' ? value : 0
}

// Approved 2026-11-02 for autofocus only. Pin the exact comparison
// base and runtime/build inputs; other patches, bases and rows get no allowance.
const autofocusApproval = {
  base: '577e3769002c467639878efe2218b2d16cc8aff6',
  fingerprint: '0c0c8746d0b2e9a6066003ef3a7baf7fe1c3e14bed4ad7ee5b8dd1d514970776',
  rows: {
  "full:dom/index:react19": {
    "min": 104,
    "gzip": 52,
    "brotli": 80
  },
  "full:dom/index:react18": {
    "min": 104,
    "gzip": 55,
    "brotli": 51
  },
  "full:dom/client:react19": {
    "min": 106,
    "gzip": 47,
    "brotli": 43
  },
  "full:dom/client:react18": {
    "min": 106,
    "gzip": 48,
    "brotli": 70
  },
  "full:client-total:react19": {
    "min": 104,
    "gzip": 57,
    "brotli": 62
  },
  "full:client-total:react18": {
    "min": 104,
    "gzip": 54,
    "brotli": 58
  },
  "default:dom/index:react19": {
    "min": 104,
    "gzip": 52,
    "brotli": 37
  },
  "default:dom/index:react18": {
    "min": 104,
    "gzip": 44,
    "brotli": 53
  },
  "default:dom/client:react19": {
    "min": 104,
    "gzip": 52,
    "brotli": 60
  },
  "default:dom/client:react18": {
    "min": 104,
    "gzip": 50,
    "brotli": 45
  },
  "default:client-total:react19": {
    "min": 104,
    "gzip": 52,
    "brotli": 90
  },
  "default:client-total:react18": {
    "min": 104,
    "gzip": 49,
    "brotli": 73
  },
  "nano:dom/index:react19": {
    "min": 135,
    "gzip": 36,
    "brotli": 41
  },
  "nano:dom/index:react18": {
    "min": 135,
    "gzip": 37,
    "brotli": 46
  },
  "nano:dom/client:react19": {
    "min": 135,
    "gzip": 60,
    "brotli": 49
  },
  "nano:dom/client:react18": {
    "min": 135,
    "gzip": 60,
    "brotli": 57
  },
  "nano:client-total:react19": {
    "min": 135,
    "gzip": 54,
    "brotli": 25
  },
  "nano:client-total:react18": {
    "min": 135,
    "gzip": 48,
    "brotli": 58
  }
}
}

const autofocusInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/late-mounted-autofocus.md'
]
export function autofocusFingerprint(root = new URL('../', import.meta.url)) {
  return fingerprintInputs(autofocusInputs, root)
}
export function autofocusAllowance(base, row, metric, fingerprint) {
  if (base !== autofocusApproval.base || fingerprint !== autofocusApproval.fingerprint)
    return 0
  const value = autofocusApproval.rows[`${row.profile}:${row.entry}:${row.target}`]?.[metric]
  return typeof value === 'number' ? value : 0
}

// Tanner approved this exact server-only shell-release cost on 2026-11-02.
const shellReleaseBase = '2a76bd9dfdb72e53357c49e5b87d3f64e3fab6b5'
const shellReleaseHash = '2b37faa65dd412be2166c19506c01b0a2801aff32b6f16dd43515243b001348d'
export function shellReleaseFingerprint(root = new URL('../', import.meta.url)) {
  return fingerprintInputs(['packages/redact/src', 'packages/redact/package.json', 'scripts/build.mjs', 'scripts/measure-size.mjs', 'scripts/test-react-compatibility-size.mjs', 'pnpm-lock.yaml', '.nvmrc', '.changeset/release-ssr-shell.md'], root)
}
export function shellReleaseAllowance(base, row, metric, fingerprint) {
  if (base !== shellReleaseBase || fingerprint !== shellReleaseHash || row.entry !== 'server/index' || !['full', 'default', 'nano'].includes(row.profile) || !['react18', 'react19'].includes(row.target)) return 0
  return ({min: 11, gzip: 4, brotli: 18})[metric] || 0
}

// Approved 2026-12-13 for the #191 stale context reader fix only. Pin the exact
// comparison base and runtime/build inputs; other patches, bases and rows get no allowance.
const staleContextApproval = {
  base: '61ad375ce3458979308861d2af70262a78da2b0b',
  fingerprint: '4a9ec756c3b4b5d278cdace1852087e8971b8a4c0089cf988a4a199def25f62c',
  rows: {
    'full:dom/client:react19': { min: 48, gzip: 10, brotli: 17 },
    'full:dom/client:react18': { min: 48, gzip: 7 },
    'full:client-total:react19': { min: 48, gzip: 5, brotli: 54 },
    'full:client-total:react18': { min: 48, brotli: 5 },
    'default:dom/client:react19': { min: 48, gzip: 23, brotli: 22 },
    'default:dom/client:react18': { min: 48, gzip: 23, brotli: 21 },
    'default:client-total:react19': { min: 48, gzip: 24, brotli: 42 },
    'default:client-total:react18': { min: 48, gzip: 17, brotli: 22 },
  },
}
const staleContextInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/suspended-context-reader-retry.md'
]
export function staleContextFingerprint(root = new URL('../', import.meta.url)) {
  return fingerprintInputs(staleContextInputs, root)
}
export function staleContextAllowance(base, row, metric, fingerprint) {
  if (base !== staleContextApproval.base || fingerprint !== staleContextApproval.fingerprint)
    return 0
  const limits = staleContextApproval.rows[`${row.profile}:${row.entry}:${row.target}`]
  return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
}

// Approved 2026-12-22 for the #201 and #202 waiting Suspense fixes only. Pin the exact
// comparison base and runtime/build inputs; other patches, bases and rows get no allowance.
const waitingSuspenseApproval = {
  base: '66b84cdeb811021216267ce00d6789a1ec8ff541',
  fingerprint: '1c8a8045239b87496a37ae2690881cd9fcbc4eacb75c18e237019465bfe6ee65',
  rows: {
    'full:dom/index:react19': { min: 86, gzip: 33, brotli: 8 },
    'full:dom/index:react18': { min: 86, gzip: 33, brotli: 61 },
    'full:dom/client:react19': { min: 93, gzip: 24, brotli: 25 },
    'full:dom/client:react18': { min: 93, gzip: 27, brotli: 74 },
    'full:client-total:react19': { min: 93, gzip: 22, brotli: 12 },
    'full:client-total:react18': { min: 93, gzip: 35, brotli: 36 },
    'default:dom/index:react19': { min: 85, gzip: 43, brotli: 51 },
    'default:dom/index:react18': { min: 85, gzip: 43, brotli: 46 },
    'default:dom/client:react19': { min: 92, gzip: 35, brotli: 29 },
    'default:dom/client:react18': { min: 92, gzip: 30, brotli: 40 },
    'default:client-total:react19': { min: 93, gzip: 24 },
    'default:client-total:react18': { min: 93, gzip: 31, brotli: 85 },
    'nano:dom/index:react19': { min: 32, gzip: 14, brotli: 27 },
    'nano:dom/index:react18': { min: 32, gzip: 13, brotli: 20 },
    'nano:dom/client:react19': { min: 32, gzip: 14 },
    'nano:dom/client:react18': { min: 32, gzip: 14, brotli: 9 },
    'nano:client-total:react19': { min: 32, gzip: 8, brotli: 13 },
    'nano:client-total:react18': { min: 32, gzip: 6, brotli: 24 },
  },
}
const waitingSuspenseInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/suspense-nested-transition-updates.md'
]
export function waitingSuspenseFingerprint(root = new URL('../', import.meta.url)) {
  return fingerprintInputs(waitingSuspenseInputs, root)
}
export function waitingSuspenseAllowance(base, row, metric, fingerprint) {
  if (base !== waitingSuspenseApproval.base || fingerprint !== waitingSuspenseApproval.fingerprint)
    return 0
  const limits = waitingSuspenseApproval.rows[`${row.profile}:${row.entry}:${row.target}`]
  return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
}

// Approved 2026-12-23 (R10, #181, #154 and #137) for this exact base and runtime.
const hydrationMismatchBase = '586d04566518573bb48dc1defdd6bfab85508956'
const hydrationMismatchFingerprint = '44ba71a015536ea097cd50ba4cfe3b5f2bb03fd53889870a9676016642353df5'
const hydrationMismatchInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/suspense-hydration-mismatch-suspend.md',
]
const hydrationMismatchRows = {
  'full:dom/client:react19': { min: 3, brotli: 29 },
  'full:dom/client:react18': { min: 3 },
  'full:client-total:react19': { min: 3, gzip: 1 },
  'full:client-total:react18': { min: 3, gzip: 1, brotli: 27 },
  'default:dom/client:react19': { min: 3, brotli: 7 },
  'default:dom/client:react18': { min: 3 },
  'default:client-total:react19': { min: 3 },
  'default:client-total:react18': { min: 3 },
}

// Approved 2026-12-23 (R37, #177) for this exact base and runtime.
const customPropertySsrBase = '92da9f1249dfab79d5f6c6a30b92d30ab1249716'
const customPropertySsrFingerprint = '136cca8a187c3357ad81220513e75c6aec503c192864818cc6aadccfccad54dc'
const customPropertySsrInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/custom-property-ssr-units.md',
]
const customPropertySsrRows = {
  'full:server/index:react19': { min: 8, gzip: 3 },
  'full:server/index:react18': { min: 8, gzip: 3, brotli: 4 },
  'default:server/index:react19': { min: 8, gzip: 3 },
  'default:server/index:react18': { min: 8, gzip: 3, brotli: 4 },
  'nano:server/index:react19': { min: 8, gzip: 3 },
  'nano:server/index:react18': { min: 8, gzip: 3, brotli: 4 },
}

// Measured under the 2026-12-24 small bug-fix rule for #144 on this base.
const netZeroStoreBase = '01ca7a4d7c80055132de5a75b5bb1aecca7ed327'
const netZeroStoreFingerprint = 'dbf81bfe63bec1f88f19bd3b1cc11cfa4f5a08618105bb713278c9a15d0353c5'
const netZeroStoreInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/fix-external-store-net-zero-loop.md',
]
const netZeroStoreRows = {
  'full:dom/index:react19': { min: 40, gzip: 17, brotli: 58 },
  'full:dom/index:react18': { min: 40, gzip: 19 },
  'full:dom/client:react19': { min: 40, gzip: 22, brotli: 28 },
  'full:dom/client:react18': { min: 40, gzip: 21, brotli: 30 },
  'full:client-total:react19': { min: 40, gzip: 23, brotli: 9 },
  'full:client-total:react18': { min: 40, gzip: 21, brotli: 19 },
  'default:dom/index:react19': { min: 39, gzip: 26, brotli: 19 },
  'default:dom/index:react18': { min: 39, gzip: 26, brotli: 51 },
  'default:dom/client:react19': { min: 40, gzip: 25, brotli: 22 },
  'default:dom/client:react18': { min: 40, gzip: 29, brotli: 30 },
  'default:client-total:react19': { min: 40, gzip: 20, brotli: 33 },
  'default:client-total:react18': { min: 40, gzip: 22, brotli: 75 },
  'nano:dom/index:react19': { min: 39, gzip: 20, brotli: 16 },
  'nano:dom/index:react18': { min: 39, gzip: 20, brotli: 17 },
  'nano:dom/client:react19': { min: 39, gzip: 20, brotli: 25 },
  'nano:dom/client:react18': { min: 39, gzip: 21, brotli: 30 },
  'nano:client-total:react19': { min: 39, gzip: 21, brotli: 13 },
  'nano:client-total:react18': { min: 39, gzip: 20 },
}

// Measured under the 2026-12-24 small bug-fix rule for #153 on this base.
const deferredObjectBase = '44132b6f9b293690579f481b98fcd8e9f63cf4df'
const deferredObjectFingerprint = '423f72eb67b7754daf8ed3ea47ebd2de9768c2c6a9aec90560aa013215923596'
const deferredObjectInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/fix-deferred-render-object-loop.md',
]
const deferredObjectRows = {
  'full:dom/index:react19': { min: 12, gzip: 10, brotli: 10 },
  'full:dom/index:react18': { min: 12, gzip: 8 },
  'full:dom/client:react19': { min: 12, gzip: 7, brotli: 12 },
  'full:dom/client:react18': { min: 12, gzip: 8, brotli: 3 },
  'full:client-total:react19': { min: 12, gzip: 10, brotli: 23 },
  'full:client-total:react18': { min: 12, gzip: 8 },
  'default:dom/index:react19': { min: 12, gzip: 6, brotli: 4 },
  'default:dom/index:react18': { min: 12, gzip: 6 },
  'default:dom/client:react19': { min: 12, gzip: 8, brotli: 5 },
  'default:dom/client:react18': { min: 12, gzip: 9, brotli: 8 },
  'default:client-total:react19': { min: 12, gzip: 7, brotli: 1 },
  'default:client-total:react18': { min: 12, gzip: 8 },
}

// Measured under the 2026-12-24 small bug-fix rule for owner document node creation on this base.
const ownerDocumentBase = 'f0725c50b96bd397da5df1277da794b79533c98a'
const ownerDocumentFingerprint = 'fa07c3e161c6e54185390638018e0b0df6b974ae237890181730cddab89fcedb'
const ownerDocumentInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/create-nodes-in-owner-document.md',
]
const ownerDocumentRows = {
  'full:dom/index:react19': { min: 22, gzip: 2, brotli: 2 },
  'full:dom/index:react18': { min: 22, gzip: 1, brotli: 17 },
  'full:dom/client:react19': { min: 22, gzip: 5 },
  'full:dom/client:react18': { min: 22, gzip: 5, brotli: 7 },
  'full:client-total:react19': { min: 22, gzip: 8 },
  'full:client-total:react18': { min: 22, gzip: 10 },
  'default:dom/index:react19': { min: 22, gzip: 3, brotli: 33 },
  'default:dom/index:react18': { min: 22, gzip: 3, brotli: 48 },
  'default:dom/client:react19': { min: 22, gzip: 4, brotli: 17 },
  'default:dom/client:react18': { min: 22, gzip: 4, brotli: 24 },
  'default:client-total:react19': { min: 22, gzip: 5, brotli: 7 },
  'default:client-total:react18': { min: 22, gzip: 6 },
  'nano:dom/index:react19': { min: 22, gzip: 6 },
  'nano:dom/index:react18': { min: 22, gzip: 6, brotli: 5 },
  'nano:dom/client:react19': { min: 22, gzip: 3, brotli: 12 },
  'nano:dom/client:react18': { min: 22, gzip: 3 },
  'nano:client-total:react19': { min: 22, gzip: 8, brotli: 40 },
  'nano:client-total:react18': { min: 22, gzip: 7, brotli: 13 },
}

// Measured under the 2026-12-24 small bug-fix rule for #196 on this base.
const hydrationAttributeBase = '729d62ffd8746490f42057e239fa958cd5749b1b'
const hydrationAttributeFingerprint = 'bd2336853e38ab615ea3d73adcfe2f93c6efcc4efb6dc8fdad6505848cbd0398'
const hydrationAttributeInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/retain-hydration-attributes.md',
]
const hydrationAttributeRows = {
  'full:dom/index:react19': { min: 204, gzip: 42, brotli: 45 },
  'full:dom/index:react18': { min: 204, gzip: 44, brotli: 21 },
  'full:dom/client:react19': { min: 204, gzip: 40, brotli: 47 },
  'full:dom/client:react18': { min: 204, gzip: 39, brotli: 39 },
  'full:client-total:react19': { min: 204, gzip: 47 },
  'full:client-total:react18': { min: 204, gzip: 47, brotli: 109 },
  'default:dom/index:react19': { min: 204, gzip: 38, brotli: 12 },
  'default:dom/index:react18': { min: 204, gzip: 38, brotli: 15 },
  'default:dom/client:react19': { min: 204, gzip: 43, brotli: 27 },
  'default:dom/client:react18': { min: 204, gzip: 43, brotli: 9 },
  'default:client-total:react19': { min: 204, gzip: 54, brotli: 36 },
  'default:client-total:react18': { min: 204, gzip: 51, brotli: 64 },
}

// Measures hiding portal elements when their Suspense boundary suspends again.
const suspendedPortalBase = '7053a6a6f39eafc6fe810a97d47d642a2c1667c3'
const suspendedPortalFingerprint = '2f571dbc27549a38aa554077d7ff12f6796d5c3829d93b86bb289030c302ba5a'
const suspendedPortalInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/hide-suspended-portals.md',
]
const suspendedPortalRows = {
  'full:dom/client:react19': { min: 142, gzip: 53, brotli: 53 },
  'full:dom/client:react18': { min: 142, gzip: 53, brotli: 31 },
  'full:client-total:react19': { min: 142, gzip: 54, brotli: 61 },
  'full:client-total:react18': { min: 142, gzip: 55, brotli: 9 },
  'default:dom/client:react19': { min: 142, gzip: 53, brotli: 45 },
  'default:dom/client:react18': { min: 142, gzip: 52, brotli: 91 },
  'default:client-total:react19': { min: 142, gzip: 56, brotli: 49 },
  'default:client-total:react18': { min: 142, gzip: 56, brotli: 32 },
}

// Measures omitting empty server style attributes.
const emptyStyleSsrBase = '4200bc8d24a3882066df3824fc9703769c72378e'
const emptyStyleSsrFingerprint = 'cbbfc0db39c0b1b4f2b72b484ed5c04f113431301969beba203bb116b7caacc1'
const emptyStyleSsrInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/ssr-empty-style.md',
]
const emptyStyleSsrRows = {
  'full:dom/index:react19': { min: 19, gzip: 9, brotli: 15 },
  'full:dom/index:react18': { min: 19, gzip: 9, brotli: 48 },
  'full:dom/client:react19': { min: 19, gzip: 10 },
  'full:dom/client:react18': { min: 19, gzip: 11, brotli: 11 },
  'full:server/index:react19': { min: 72, gzip: 20, brotli: 27 },
  'full:server/index:react18': { min: 72, gzip: 18, brotli: 29 },
  'full:client-total:react19': { min: 19, gzip: 5, brotli: 47 },
  'full:client-total:react18': { min: 19, gzip: 5, brotli: 7 },
  'default:dom/index:react19': { min: 19, gzip: 7, brotli: 10 },
  'default:dom/index:react18': { min: 19, gzip: 7 },
  'default:dom/client:react19': { min: 19, gzip: 6, brotli: 10 },
  'default:dom/client:react18': { min: 19, gzip: 7, brotli: 17 },
  'default:server/index:react19': { min: 72, gzip: 20, brotli: 27 },
  'default:server/index:react18': { min: 72, gzip: 18, brotli: 29 },
  'default:client-total:react19': { min: 19, gzip: 5 },
  'default:client-total:react18': { min: 19, gzip: 4, brotli: 1 },
  'nano:dom/index:react19': { min: 19, gzip: 6, brotli: 14 },
  'nano:dom/index:react18': { min: 19, gzip: 6, brotli: 9 },
  'nano:dom/client:react19': { min: 19, gzip: 8 },
  'nano:dom/client:react18': { min: 19, gzip: 7, brotli: 11 },
  'nano:server/index:react19': { min: 72, gzip: 20, brotli: 27 },
  'nano:server/index:react18': { min: 72, gzip: 18, brotli: 29 },
  'nano:client-total:react19': { min: 19, gzip: 5 },
  'nano:client-total:react18': { min: 19, gzip: 5, brotli: 13 },
}

// Measured lazy memo correctness fix, scoped to the exact comparison inputs.
const lazyMemoBase = 'ba9fc52c5a89fbf8dd0797a365f36ce790ac3bed'
const lazyMemoFingerprint = 'e56cc8736214c903c5a1dc08ef16099e1b95e725c46dff72d9357d4935c24f15'
const lazyMemoInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/lazy-memo-pending.md',
]
const lazyMemoRows = {
  'full:dom/index:react19': { min: 10, gzip: 1, brotli: 12 },
  'full:dom/index:react18': { min: 10, gzip: 1, brotli: 29 },
  'full:dom/client:react19': { min: 17, gzip: 8, brotli: 10 },
  'full:dom/client:react18': { min: 17, gzip: 6, brotli: 3 },
  'full:client-total:react19': { min: 17, gzip: 7 },
  'full:client-total:react18': { min: 17, gzip: 6, brotli: 13 },
  'default:dom/index:react19': { min: 10, gzip: 3 },
  'default:dom/index:react18': { min: 10, gzip: 3, brotli: 5 },
  'default:dom/client:react19': { min: 17, gzip: 8, brotli: 32 },
  'default:dom/client:react18': { min: 17, gzip: 8 },
  'default:client-total:react19': { min: 17, gzip: 5, brotli: 19 },
  'default:client-total:react18': { min: 17, gzip: 9, brotli: 10 },
  'nano:dom/index:react19': { min: 10, gzip: 3, brotli: 7 },
  'nano:dom/index:react18': { min: 10, gzip: 3, brotli: 1 },
  'nano:dom/client:react19': { min: 17, gzip: 6, brotli: 10 },
  'nano:dom/client:react18': { min: 17, gzip: 6, brotli: 2 },
  'nano:client-total:react19': { min: 17, gzip: 5, brotli: 16 },
  'nano:client-total:react18': { min: 17, gzip: 5 },
}

// Measured nullish className correctness fix, scoped to the exact comparison inputs.
const nullishClassNameBase = '48ed8d8f8488dc717c4b6c06781644577f1b66f2'
const nullishClassNameFingerprint = '329c59590909c90273e66ee445d0b8d78697ffc2af2e4dc4494ad7234e24d5ab'
const nullishClassNameInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/nullish-classname-attribute.md',
]
const nullishClassNameRows = {
  'full:dom/index:react19': { min: 38, gzip: 13, brotli: 13 },
  'full:dom/index:react18': { min: 38, gzip: 13 },
  'full:dom/client:react19': { min: 38, gzip: 17, brotli: 15 },
  'full:dom/client:react18': { min: 38, gzip: 15, brotli: 69 },
  'full:client-total:react19': { min: 38, gzip: 13, brotli: 37 },
  'full:client-total:react18': { min: 38, gzip: 14, brotli: 44 },
  'default:dom/index:react19': { min: 38, gzip: 13, brotli: 14 },
  'default:dom/index:react18': { min: 38, gzip: 12, brotli: 25 },
  'default:dom/client:react19': { min: 38, gzip: 15 },
  'default:dom/client:react18': { min: 38, gzip: 14, brotli: 8 },
  'default:client-total:react19': { min: 38, gzip: 14, brotli: 7 },
  'default:client-total:react18': { min: 38, gzip: 13 },
  'nano:dom/index:react19': { min: 38, gzip: 12, brotli: 4 },
  'nano:dom/index:react18': { min: 38, gzip: 12, brotli: 52 },
  'nano:dom/client:react19': { min: 38, gzip: 12, brotli: 23 },
  'nano:dom/client:react18': { min: 38, gzip: 12, brotli: 20 },
  'nano:client-total:react19': { min: 38, gzip: 12 },
  'nano:client-total:react18': { min: 38, gzip: 13, brotli: 17 },
}

// Measured foreignObject HTML namespace correctness fix, scoped to the exact comparison inputs.
const foreignObjectBase = 'f3b2009b3f379f6fa0c07478d11ac6e2485bd0f5'
const foreignObjectFingerprint = '20dbd3cbe6ef94cf05f5fdfce45de5616ea24c2da0bdb9ec9c34a57dfed7485f'
const foreignObjectInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/html-in-svg-foreign-object.md',
]
const foreignObjectRows = {
  'full:dom/index:react19': { min: 5, gzip: 10 },
  'full:dom/index:react18': { min: 5, gzip: 10, brotli: 16 },
  'full:dom/client:react19': { min: 5, gzip: 15, brotli: 68 },
  'full:dom/client:react18': { min: 5, gzip: 15, brotli: 19 },
  'full:client-total:react19': { min: 5, gzip: 14, brotli: 18 },
  'full:client-total:react18': { min: 5, gzip: 6 },
  'default:dom/index:react19': { min: 5, gzip: 6, brotli: 23 },
  'default:dom/index:react18': { min: 5, gzip: 7, brotli: 12 },
  'default:dom/client:react19': { min: 5, gzip: 13, brotli: 10 },
  'default:dom/client:react18': { min: 5, gzip: 13, brotli: 22 },
  'default:client-total:react19': { min: 5, gzip: 14, brotli: 67 },
  'default:client-total:react18': { min: 5, gzip: 5, brotli: 74 },
  'nano:dom/index:react19': { min: 5, gzip: 4, brotli: 2 },
  'nano:dom/index:react18': { min: 5, gzip: 4 },
  'nano:dom/client:react19': { min: 5, gzip: 2, brotli: 8 },
  'nano:dom/client:react18': { min: 5, gzip: 2, brotli: 11 },
  'nano:client-total:react19': { min: 5, gzip: 11, brotli: 28 },
  'nano:client-total:react18': { min: 5, gzip: 11, brotli: 22 },
}

// Measured DOM commit event correctness fix, scoped to the exact comparison inputs.
const commitEventBase = '0b57aed9354dca724ac1a245a36624cf0216a0fb'
const commitEventFingerprint = '24c0af61a0c0a94ca938d66887ac2933458eca747f786f6a7a507c9be448ed80'
const commitEventInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/skip-events-during-commit.md',
]
const commitEventRows = {
  'full:dom/index:react19': { min: 92, gzip: 30, brotli: 73 },
  'full:dom/index:react18': { min: 92, gzip: 29, brotli: 28 },
  'full:dom/client:react19': { min: 92, gzip: 41, brotli: 25 },
  'full:dom/client:react18': { min: 92, gzip: 42 },
  'full:client-total:react19': { min: 92, gzip: 40 },
  'full:client-total:react18': { min: 92, gzip: 36, brotli: 49 },
  'default:dom/index:react19': { min: 92, gzip: 38, brotli: 29 },
  'default:dom/index:react18': { min: 92, gzip: 38, brotli: 6 },
  'default:dom/client:react19': { min: 94, gzip: 41, brotli: 70 },
  'default:dom/client:react18': { min: 94, gzip: 41, brotli: 13 },
  'default:client-total:react19': { min: 92, gzip: 31, brotli: 49 },
  'default:client-total:react18': { min: 92, gzip: 38 },
  'nano:dom/index:react19': { min: 91, gzip: 28, brotli: 89 },
  'nano:dom/index:react18': { min: 91, gzip: 28, brotli: 60 },
  'nano:dom/client:react19': { min: 91, gzip: 44, brotli: 35 },
  'nano:dom/client:react18': { min: 91, gzip: 45, brotli: 37 },
  'nano:client-total:react19': { min: 92, gzip: 32, brotli: 39 },
  'nano:client-total:react18': { min: 92, gzip: 39, brotli: 23 },
}

// Measured unnamed ViewTransition hydration ID correctness fix, scoped to the exact comparison inputs.
const unnamedViewTransitionIdsBase = '409eb44922b133954e949cbbb98ef34aaf029f88'
const unnamedViewTransitionIdsFingerprint = '0b3568d192da5f48e2d8deabc354a68b65a70c81749fa4ffb821892f8c125d15'
const unnamedViewTransitionIdsInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/keep-unnamed-view-transition-ids.md',
]
const unnamedViewTransitionIdsRows = {
  'full:dom/index:react19': { min: 71, gzip: 29, brotli: 29 },
  'full:dom/index:react18': { min: 71, gzip: 29, brotli: 14 },
  'full:dom/client:react19': { min: 77, gzip: 17, brotli: 18 },
  'full:dom/client:react18': { min: 77, gzip: 19, brotli: 28 },
  'full:client-total:react19': { min: 71, gzip: 25, brotli: 48 },
  'full:client-total:react18': { min: 71, gzip: 28, brotli: 14 },
  'default:dom/index:react19': { min: 71, gzip: 38, brotli: 78 },
  'default:dom/index:react18': { min: 71, gzip: 37, brotli: 70 },
  'default:dom/client:react19': { min: 77, gzip: 34 },
  'default:dom/client:react18': { min: 77, gzip: 29, brotli: 42 },
  'default:client-total:react19': { min: 71, gzip: 22 },
  'default:client-total:react18': { min: 71, gzip: 25, brotli: 18 },
  'nano:dom/client:react19': { min: 6, gzip: 2, brotli: 1 },
  'nano:dom/client:react18': { min: 6, gzip: 2, brotli: 3 },
}

// Measured transition error recovery fix, scoped to the exact comparison inputs.
const transitionErrorBase = '6f0989bab7ca1bdca9a861bb640efd217d50b9b4'
const transitionErrorFingerprint = '9d87042b059a73647313d27da627bc3d58a83a57cdab0ab12272905276e2ec28'
const transitionErrorInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/fix-transition-error-suspense.md',
]
const transitionErrorRows = {
  'full:dom/index:react19': { min: 86, gzip: 44, brotli: 16 },
  'full:dom/index:react18': { min: 86, gzip: 43, brotli: 33 },
  'full:dom/client:react19': { min: 84, gzip: 48, brotli: 53 },
  'full:dom/client:react18': { min: 84, gzip: 48, brotli: 37 },
  'full:client-total:react19': { min: 82, gzip: 43, brotli: 38 },
  'full:client-total:react18': { min: 82, gzip: 44, brotli: 88 },
  'default:dom/index:react19': { min: 83, gzip: 39 },
  'default:dom/index:react18': { min: 83, gzip: 40 },
  'default:dom/client:react19': { min: 81, gzip: 45, brotli: 38 },
  'default:dom/client:react18': { min: 79, gzip: 44, brotli: 45 },
  'default:client-total:react19': { min: 81, gzip: 49, brotli: 36 },
  'default:client-total:react18': { min: 81, gzip: 44, brotli: 74 },
  'nano:dom/index:react19': { min: 46, gzip: 15 },
  'nano:dom/index:react18': { min: 46, gzip: 16 },
  'nano:dom/client:react19': { min: 46, gzip: 18, brotli: 14 },
  'nano:dom/client:react18': { min: 46, gzip: 17, brotli: 4 },
  'nano:client-total:react19': { min: 46, gzip: 13, brotli: 45 },
  'nano:client-total:react18': { min: 46, gzip: 11, brotli: 17 },
}

// Exact comparison costs for the server wrapper fix.
const serverWrapperBase = 'ac241104a0e3b741e800f1681a8e60752190be34'
const serverWrapperFingerprint = 'e719dc74657f37f4ccf4e0f85e90107b61d9f08863bfd4cf80bac55d1122217e'
const serverWrapperInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/server-transparent-wrappers.md',
]
const serverWrapperRows = {
  'full:server/index:react19': { min: 171, gzip: 83, brotli: 91 },
  'full:server/index:react18': { min: 171, gzip: 83, brotli: 87 },
  'default:server/index:react19': { min: 171, gzip: 83, brotli: 91 },
  'default:server/index:react18': { min: 171, gzip: 83, brotli: 87 },
  'nano:server/index:react19': { min: 171, gzip: 83, brotli: 91 },
  'nano:server/index:react18': { min: 171, gzip: 83, brotli: 87 },
}

const suspendedTextBase = '7d63656a4c10835f3dfcf6bfdb032e88ab5d950e'
const suspendedTextFingerprint = 'c85015588c3b5386a8ac12ddfb425d7b8e4601bfc7395c347310e8fa1e1e840b'
const suspendedTextInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/hide-suspended-text.md',
]
const suspendedTextRows = {
  'full:dom/client:react19': { min: 115, gzip: 46, brotli: 32 },
  'full:dom/client:react18': { min: 115, gzip: 47, brotli: 105 },
  'full:client-total:react19': { min: 115, gzip: 51, brotli: 24 },
  'full:client-total:react18': { min: 115, gzip: 53 },
  'default:dom/client:react19': { min: 115, gzip: 49, brotli: 44 },
  'default:dom/client:react18': { min: 117, gzip: 50, brotli: 45 },
  'default:client-total:react19': { min: 115, gzip: 51, brotli: 40 },
  'default:client-total:react18': { min: 115, gzip: 54 },
}

const retiredMarkersBase = '13e9098d09e759bf366419a44781d4b46e07a879'
const retiredMarkersFingerprint = 'e3893c7a2ebded1e67992e5684839084f4438f49b2e9091ec878f60b5d690442'
const retiredMarkersInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/retire-server-suspense-markers.md',
]
const retiredMarkersRows = {
  'full:dom/client:react19': { min: 48, gzip: 17, brotli: 29 },
  'full:dom/client:react18': { min: 48, gzip: 16, brotli: 17 },
  'full:client-total:react19': { min: 48, gzip: 19, brotli: 42 },
  'full:client-total:react18': { min: 48, gzip: 18, brotli: 53 },
  'default:dom/client:react19': { min: 50, gzip: 20, brotli: 6 },
  'default:dom/client:react18': { min: 50, gzip: 21 },
  'default:client-total:react19': { min: 48, gzip: 20 },
  'default:client-total:react18': { min: 48, gzip: 19, brotli: 72 },
}

// Measured #237 comparison increases for the exact build inputs.
const hostRemovalBase = '320a34a00400648a4596ceb14b3cb967540644dd'
const hostRemovalFingerprint = 'b8ced8155a8eec7a7735191185c05b84c904c8d78f4a0f29f854132c60bf82b4'
const hostRemovalInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/keep-independent-root-updates.md',
]
const hostRemovalRows = {
  'full:dom/index:react19': { min: 93, gzip: 31, brotli: 35 },
  'full:dom/index:react18': { min: 93, gzip: 33, brotli: 24 },
  'full:dom/client:react19': { min: 165, gzip: 62, brotli: 7 },
  'full:dom/client:react18': { min: 165, gzip: 64, brotli: 40 },
  'full:client-total:react19': { min: 167, gzip: 71, brotli: 31 },
  'full:client-total:react18': { min: 167, gzip: 72, brotli: 34 },
  'default:dom/index:react19': { min: 93, gzip: 32, brotli: 87 },
  'default:dom/index:react18': { min: 93, gzip: 31, brotli: 107 },
  'default:dom/client:react19': { min: 171, gzip: 97, brotli: 63 },
  'default:dom/client:react18': { min: 171, gzip: 90, brotli: 96 },
  'default:client-total:react19': { min: 171, gzip: 58, brotli: 117 },
  'default:client-total:react18': { min: 171, gzip: 61, brotli: 24 },
  'nano:dom/index:react19': { min: 93, gzip: 35, brotli: 55 },
  'nano:dom/index:react18': { min: 93, gzip: 35, brotli: 32 },
  'nano:dom/client:react19': { min: 93, gzip: 34, brotli: 26 },
  'nano:dom/client:react18': { min: 93, gzip: 35, brotli: 34 },
  'nano:client-total:react19': { min: 93, gzip: 31 },
  'nano:client-total:react18': { min: 93, gzip: 33, brotli: 28 },
}

// Measured #163 portal sibling ordering comparison increases for the exact build inputs.
const portalSiblingLinksBase = '6b0e05ff3c00abb9a2aad1760a5296a81e8747bc'
const portalSiblingLinksFingerprint = 'f274c598c025430afc0c51d2abbbcf0a16a7f200258f8f16087276cdd7bc93dc'
const portalSiblingLinksInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/portal-sibling-links.md',
]
const portalSiblingLinksRows = {
  'full:dom/index:react19': { min: 243, gzip: 77, brotli: 69 },
  'full:dom/index:react18': { min: 243, gzip: 76, brotli: 78 },
  'full:dom/client:react19': { min: 243, gzip: 80, brotli: 139 },
  'full:dom/client:react18': { min: 243, gzip: 79, brotli: 23 },
  'full:client-total:react19': { min: 243, gzip: 81, brotli: 53 },
  'full:client-total:react18': { min: 243, gzip: 79, brotli: 83 },
  'default:dom/index:react19': { min: 243, gzip: 76, brotli: 52 },
  'default:dom/index:react18': { min: 243, gzip: 76, brotli: 1 },
  'default:dom/client:react19': { min: 243, gzip: 96, brotli: 78 },
  'default:dom/client:react18': { min: 243, gzip: 103, brotli: 38 },
  'default:client-total:react19': { min: 245, gzip: 89, brotli: 21 },
  'default:client-total:react18': { min: 245, gzip: 87, brotli: 85 },
  'nano:dom/index:react19': { min: 243, gzip: 96, brotli: 90 },
  'nano:dom/index:react18': { min: 243, gzip: 98, brotli: 100 },
  'nano:dom/client:react19': { min: 243, gzip: 92, brotli: 71 },
  'nano:dom/client:react18': { min: 243, gzip: 92, brotli: 122 },
  'nano:client-total:react19': { min: 243, gzip: 100, brotli: 82 },
  'nano:client-total:react18': { min: 243, gzip: 97, brotli: 77 },
}

// Exact compatibility deltas for retiring removed streaming boundaries.
const deletedPendingRangesBase = '856fcaf6f10d2292f441c5824a2e41675e7d5e66'
const deletedPendingRangesFingerprint = 'bf4c605c9b143e8c4fa12e1a085c5970a21537851d456f676277542c0762c61c'
const deletedPendingRangesInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/pending-boundary-deletion.md',
]
const deletedPendingRangesRows = {
  'full:dom/index:react19': { min: 205, gzip: 86, brotli: 41 },
  'full:dom/index:react18': { min: 205, gzip: 86, brotli: 67 },
  'full:dom/client:react19': { min: 383, gzip: 163, brotli: 136 },
  'full:dom/client:react18': { min: 383, gzip: 163, brotli: 209 },
  'full:server/index:react19': { min: 89, gzip: 29, brotli: 8 },
  'full:server/index:react18': { min: 89, gzip: 28, brotli: 9 },
  'full:client-total:react19': { min: 379, gzip: 130, brotli: 154 },
  'full:client-total:react18': { min: 379, gzip: 142, brotli: 214 },
  'default:dom/index:react19': { min: 205, gzip: 77, brotli: 35 },
  'default:dom/index:react18': { min: 205, gzip: 79, brotli: 49 },
  'default:dom/client:react19': { min: 379, gzip: 156, brotli: 142 },
  'default:dom/client:react18': { min: 379, gzip: 160, brotli: 117 },
  'default:server/index:react19': { min: 89, gzip: 29, brotli: 8 },
  'default:server/index:react18': { min: 89, gzip: 28, brotli: 9 },
  'default:client-total:react19': { min: 379, gzip: 146, brotli: 108 },
  'default:client-total:react18': { min: 379, gzip: 155, brotli: 184 },
  'nano:dom/index:react19': { min: 205, gzip: 81, brotli: 41 },
  'nano:dom/index:react18': { min: 205, gzip: 79, brotli: 68 },
  'nano:dom/client:react19': { min: 205, gzip: 89, brotli: 77 },
  'nano:dom/client:react18': { min: 205, gzip: 90, brotli: 20 },
  'nano:server/index:react19': { min: 89, gzip: 29, brotli: 8 },
  'nano:server/index:react18': { min: 89, gzip: 28, brotli: 9 },
  'nano:client-total:react19': { min: 205, gzip: 80, brotli: 118 },
  'nano:client-total:react18': { min: 205, gzip: 79, brotli: 118 },
}

// Exact compatibility deltas for retiring late server chunks after client rendering.
const lateStreamRangeRetirementBase = 'f5fc8cdc437306033f6912778a10276239cb6606'
const lateStreamRangeRetirementFingerprint = '72c4c749ff24bbd4e4ccf0c8a724fbb5c01b3b5a64188333452c2cc3835d2bb9'
const lateStreamRangeRetirementInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/keep-client-rendered-stream-boundary.md',
]
const lateStreamRangeRetirementRows = {
  'full:dom/client:react19': { min: 52, gzip: 18 },
  'full:dom/client:react18': { min: 52, gzip: 17, brotli: 23 },
  'full:server/index:react19': { min: 422, gzip: 127, brotli: 124 },
  'full:server/index:react18': { min: 422, gzip: 128, brotli: 125 },
  'full:client-total:react19': { min: 52, gzip: 20, brotli: 38 },
  'full:client-total:react18': { min: 52, gzip: 19 },
  'default:dom/client:react19': { min: 52, gzip: 19, brotli: 29 },
  'default:dom/client:react18': { min: 52, gzip: 18, brotli: 29 },
  'default:server/index:react19': { min: 422, gzip: 127, brotli: 124 },
  'default:server/index:react18': { min: 422, gzip: 128, brotli: 125 },
  'default:client-total:react19': { min: 52, gzip: 20, brotli: 36 },
  'default:client-total:react18': { min: 52, gzip: 20 },
  'nano:server/index:react19': { min: 422, gzip: 127, brotli: 124 },
  'nano:server/index:react18': { min: 422, gzip: 128, brotli: 125 },
}

// Exact compatibility deltas for retrying a hydrated pending fallback that suspends.
const pendingFallbackSuspendBase = 'c39e8b517ee5adb7da290932109c15f984ab6143'
const pendingFallbackSuspendFingerprint = 'efb0bfb601eddc2be7c1e0037fb1c795f5e8facb67a7525c7f29ee3cea922c57'
const pendingFallbackSuspendInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/pending-fallback-suspend.md',
]
const pendingFallbackSuspendRows = {
  'full:dom/index:react19': { min: 37, gzip: 21, brotli: 18 },
  'full:dom/index:react18': { min: 37, gzip: 21, brotli: 2 },
  'full:dom/client:react19': { min: 37, gzip: 16, brotli: 17 },
  'full:dom/client:react18': { min: 37, gzip: 17 },
  'full:client-total:react19': { min: 37, gzip: 14, brotli: 5 },
  'full:client-total:react18': { min: 37, gzip: 16, brotli: 25 },
  'default:dom/index:react19': { min: 37, gzip: 21 },
  'default:dom/index:react18': { min: 37, gzip: 21, brotli: 71 },
  'default:dom/client:react19': { min: 37, gzip: 16 },
  'default:dom/client:react18': { min: 37, gzip: 14, brotli: 32 },
  'default:client-total:react19': { min: 37, gzip: 16, brotli: 1 },
  'default:client-total:react18': { min: 37, gzip: 16, brotli: 52 },
  'nano:dom/index:react19': { min: 37, gzip: 18, brotli: 53 },
  'nano:dom/index:react18': { min: 37, gzip: 20 },
  'nano:dom/client:react19': { min: 37, gzip: 18, brotli: 13 },
  'nano:dom/client:react18': { min: 37, gzip: 17, brotli: 29 },
  'nano:client-total:react19': { min: 37, gzip: 17 },
  'nano:client-total:react18': { min: 37, gzip: 17 },
}

const renderToStringSuspenseBase = '148c1c1e4b3c954d5f361326a6ff51788c2509a3'
const renderToStringSuspenseFingerprint = '35111283a5bb2855a6d434ecffd28c0059081a19e9e938e8de17102592de5d2e'
const renderToStringSuspenseInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/rendertostring-suspense-client-render.md',
]
const renderToStringSuspenseRows = {
  'full:dom/client:react19': { min: 8, gzip: 3 },
  'full:dom/client:react18': { min: 8, gzip: 2 },
  'full:server/index:react19': { min: 19, gzip: 5, brotli: 17 },
  'full:server/index:react18': { min: 19, gzip: 6, brotli: 10 },
  'full:client-total:react19': { min: 8, gzip: 3 },
  'full:client-total:react18': { min: 8, gzip: 5, brotli: 35 },
  'default:dom/client:react19': { min: 8, gzip: 1, brotli: 19 },
  'default:dom/client:react18': { min: 8, gzip: 4 },
  'default:server/index:react19': { min: 19, gzip: 5, brotli: 17 },
  'default:server/index:react18': { min: 19, gzip: 6, brotli: 10 },
  'default:client-total:react19': { min: 8, gzip: 3, brotli: 5 },
  'default:client-total:react18': { min: 8, gzip: 1 },
  'nano:server/index:react19': { min: 19, gzip: 5, brotli: 17 },
  'nano:server/index:react18': { min: 19, gzip: 6, brotli: 10 },
}

const activityRevealFallbackBase = '55d27851fde2097ef065386e56edf038b5fe3872'
const activityRevealFallbackFingerprint = 'c319210ecddeb2d349200c64224477b8344558e5827261627aa2162f20704525'
const activityRevealFallbackInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/activity-suspense-reveal.md',
]
const activityRevealFallbackRows = {
  'full:dom/client:react19': { brotli: 44 },
  'full:client-total:react19': { brotli: 37 },
  'default:dom/client:react19': { gzip: 1 },
  'default:dom/client:react18': { brotli: 12 },
  'default:client-total:react18': { brotli: 7 },
}

const firefoxMouseGettersBase = '29d050fd5e3caf0070a495c27d1333c67535856a'
const firefoxMouseGettersFingerprint = '3c516e5266e78f5f0356e113d12ec720f2171afa7bde4966ffb370614d46b4fd'
const firefoxMouseGettersInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/firefox-moz-getters.md',
]
const firefoxMouseGettersRows = {
  'full:dom/index:react19': { min: 41, gzip: 27, brotli: 82 },
  'full:dom/index:react18': { min: 41, gzip: 29, brotli: 17 },
  'full:dom/client:react19': { min: 41, gzip: 29 },
  'full:dom/client:react18': { min: 41, gzip: 28, brotli: 65 },
  'full:client-total:react19': { min: 41, gzip: 26, brotli: 21 },
  'full:client-total:react18': { min: 41, gzip: 24, brotli: 35 },
  'default:dom/index:react19': { min: 41, gzip: 28, brotli: 86 },
  'default:dom/index:react18': { min: 41, gzip: 26 },
  'default:dom/client:react19': { min: 41, gzip: 25, brotli: 20 },
  'default:dom/client:react18': { min: 41, gzip: 26, brotli: 7 },
  'default:client-total:react19': { min: 41, gzip: 24, brotli: 70 },
  'default:client-total:react18': { min: 41, gzip: 25 },
  'nano:dom/index:react19': { min: 41, gzip: 27 },
  'nano:dom/index:react18': { min: 41, gzip: 27, brotli: 29 },
  'nano:dom/client:react19': { min: 41, gzip: 28, brotli: 21 },
  'nano:dom/client:react18': { min: 41, gzip: 28, brotli: 8 },
  'nano:client-total:react19': { min: 41, gzip: 25, brotli: 69 },
  'nano:client-total:react18': { min: 41, gzip: 25, brotli: 11 },
}

const activityDisplayPropertyBase = '06121114573afd8c73a554fd6eced819c41a704e'
const activityDisplayPropertyFingerprint = '4fbe69e1959e5f9b39b516d57c895ec744ad8ecf02cacb67c6adbbbcde6f16da'
const activityDisplayPropertyInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/activity-display-property.md',
]
const activityDisplayPropertyRows = {
  'full:dom/client:react19': { min: 69, gzip: 19, brotli: 34 },
  'full:dom/client:react18': { min: 69, gzip: 20, brotli: 59 },
  'full:client-total:react19': { min: 69, gzip: 20 },
  'full:client-total:react18': { min: 69, gzip: 21, brotli: 23 },
  'default:dom/client:react19': { min: 69, gzip: 23, brotli: 35 },
  'default:dom/client:react18': { min: 69, gzip: 20, brotli: 20 },
  'default:client-total:react19': { min: 69, gzip: 21, brotli: 12 },
  'default:client-total:react18': { min: 69, gzip: 20, brotli: 46 },
}

const inputCheckedCoercionBase = '9f2a4cbed633bdb064c551d400288fb80b729af0'
const inputCheckedCoercionFingerprint = '773041e9811a1e1a8a816b6425174be4e0446f7c3b289c6d9b818698714b79e7'
const inputCheckedCoercionInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/checked-function-symbol.md',
]
const inputCheckedCoercionRows = {
  'full:dom/index:react19': { min: 54, gzip: 16 },
  'full:dom/index:react18': { min: 54, gzip: 9, brotli: 27 },
  'full:dom/client:react19': { min: 54, gzip: 25, brotli: 13 },
  'full:dom/client:react18': { min: 54, gzip: 26 },
  'full:server/index:react19': { min: 82, gzip: 27, brotli: 45 },
  'full:server/index:react18': { min: 82, gzip: 27, brotli: 40 },
  'full:client-total:react19': { min: 54, gzip: 23, brotli: 45 },
  'full:client-total:react18': { min: 54, gzip: 8, brotli: 13 },
  'default:dom/index:react19': { min: 54 },
  'default:dom/index:react18': { min: 54, brotli: 23 },
  'default:dom/client:react19': { min: 54, gzip: 21 },
  'default:dom/client:react18': { min: 54, gzip: 21, brotli: 38 },
  'default:server/index:react19': { min: 82, gzip: 27, brotli: 45 },
  'default:server/index:react18': { min: 82, gzip: 27, brotli: 40 },
  'default:client-total:react19': { min: 54, gzip: 10 },
  'default:client-total:react18': { min: 54, gzip: 3, brotli: 31 },
  'nano:dom/index:react19': { min: 54, gzip: 17, brotli: 39 },
  'nano:dom/index:react18': { min: 54, gzip: 17, brotli: 15 },
  'nano:dom/client:react19': { min: 54, gzip: 14, brotli: 24 },
  'nano:dom/client:react18': { min: 54, gzip: 14, brotli: 12 },
  'nano:server/index:react19': { min: 82, gzip: 27, brotli: 45 },
  'nano:server/index:react18': { min: 82, gzip: 27, brotli: 40 },
  'nano:client-total:react19': { min: 54, gzip: 14 },
  'nano:client-total:react18': { min: 54, gzip: 19, brotli: 33 },
}

const annotatedServerErrorBase = '61a478f64f0e2e53d145d7b2ff554327e33abc34'
const annotatedServerErrorFingerprint = '0881c946d1e37207508d548fc331d1f8293994663c3288093e82dda9f172eed9'
const annotatedServerErrorInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/report-hydrated-server-errors.md',
]
const annotatedServerErrorRows = {
  'full:dom/client:react19': { min: 292, gzip: 97, brotli: 124 },
  'full:dom/client:react18': { min: 292, gzip: 98, brotli: 124 },
  'full:client-total:react19': { min: 292, gzip: 106, brotli: 141 },
  'full:client-total:react18': { min: 292, gzip: 104, brotli: 109 },
  'default:dom/client:react19': { min: 292, gzip: 104, brotli: 123 },
  'default:dom/client:react18': { min: 292, gzip: 108, brotli: 103 },
  'default:client-total:react19': { min: 292, gzip: 112, brotli: 92 },
  'default:client-total:react18': { min: 292, gzip: 110, brotli: 38 },
}

const forwardRefPropsIdentityBase = '4555ee77e2682935242ff4f03730385e6aac069e'
const forwardRefPropsIdentityFingerprint = 'ff01dda0fb030358a8181a5d7908827a921b397a8c203b7b7bb3bcb8d4df951c'
const forwardRefPropsIdentityInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/preserve-forward-ref-props.md',
]
const forwardRefPropsIdentityRows = {
  'full:dom/client:react19': { min: 63, gzip: 20, brotli: 78 },
  'full:dom/client:react18': { min: 63, gzip: 19, brotli: 15 },
  'full:client-total:react19': { min: 63, gzip: 27 },
  'full:client-total:react18': { min: 63, gzip: 31 },
  'default:dom/client:react19': { min: 63, gzip: 27, brotli: 7 },
  'default:dom/client:react18': { min: 63, gzip: 27 },
  'default:client-total:react19': { min: 63, gzip: 21, brotli: 21 },
  'default:client-total:react18': { min: 63, gzip: 25, brotli: 36 },
}

const customFormResetMethodsBase = 'eaf3a8bce075900acc028959610fab9209236093'
const customFormResetMethodsFingerprint = '51500877b7baa9b24cc9876f3e42f38ec73b6195b20587c73e407dd9bda80b45'
const customFormResetMethodsInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/respect-form-reset-overrides.md',
]
const customFormResetMethodsRows = {
  'full:dom/index:react19': { min: 122, gzip: 48 },
  'full:dom/index:react18': { min: 122, gzip: 54, brotli: 57 },
  'full:dom/client:react19': { min: 122, gzip: 39, brotli: 9 },
  'full:dom/client:react18': { min: 122, gzip: 40 },
  'full:client-total:react19': { min: 122, gzip: 42, brotli: 16 },
  'full:client-total:react18': { min: 122, gzip: 43, brotli: 54 },
  'default:dom/index:react19': { min: 122, gzip: 48, brotli: 22 },
  'default:dom/index:react18': { min: 122, gzip: 48, brotli: 26 },
  'default:dom/client:react19': { min: 122, gzip: 42, brotli: 99 },
  'default:dom/client:react18': { min: 122, gzip: 43, brotli: 117 },
  'default:client-total:react19': { min: 122, gzip: 47, brotli: 37 },
  'default:client-total:react18': { min: 122, gzip: 46, brotli: 19 },
  'nano:dom/index:react19': { min: 122, gzip: 43, brotli: 29 },
  'nano:dom/index:react18': { min: 122, gzip: 43, brotli: 35 },
  'nano:dom/client:react19': { min: 122, gzip: 42, brotli: 31 },
  'nano:dom/client:react18': { min: 122, gzip: 42, brotli: 77 },
  'nano:client-total:react19': { min: 122, gzip: 42, brotli: 90 },
  'nano:client-total:react18': { min: 122, gzip: 43, brotli: 21 },
}

const svgGradientStopBase = '2255e5e28dc7a916fc1133fd3387f9a0df0b2efc'
const svgGradientStopFingerprint = '5f63f14e76ad14abb547a64b8c78d94a0b9cb4e422f9b87da31fd6a3a698ffdd'
const svgGradientStopInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/svg-gradient-stop-attributes.md',
]
const svgGradientStopRows = {
  'full:dom/index:react19': { min: 38, gzip: 16 },
  'full:dom/index:react18': { min: 38, gzip: 16 },
  'full:dom/client:react19': { min: 38, gzip: 17 },
  'full:dom/client:react18': { min: 38, gzip: 17, brotli: 1 },
  'full:server/index:react19': { min: 38, gzip: 14 },
  'full:server/index:react18': { min: 38, gzip: 14, brotli: 29 },
  'full:client-total:react19': { min: 38, gzip: 19, brotli: 49 },
  'full:client-total:react18': { min: 38, gzip: 20, brotli: 46 },
  'default:dom/index:react19': { min: 38, gzip: 18, brotli: 21 },
  'default:dom/index:react18': { min: 38, gzip: 18, brotli: 57 },
  'default:dom/client:react19': { min: 38, gzip: 20 },
  'default:dom/client:react18': { min: 38, gzip: 20, brotli: 21 },
  'default:server/index:react19': { min: 38, gzip: 14 },
  'default:server/index:react18': { min: 38, gzip: 14, brotli: 29 },
  'default:client-total:react19': { min: 38, gzip: 17 },
  'default:client-total:react18': { min: 38, gzip: 16, brotli: 13 },
  'nano:dom/index:react19': { min: 38, gzip: 16 },
  'nano:dom/index:react18': { min: 38, gzip: 17, brotli: 88 },
  'nano:dom/client:react19': { min: 38, gzip: 16, brotli: 12 },
  'nano:dom/client:react18': { min: 38, gzip: 17, brotli: 13 },
  'nano:server/index:react19': { min: 38, gzip: 14 },
  'nano:server/index:react18': { min: 38, gzip: 14, brotli: 29 },
  'nano:client-total:react19': { min: 38, gzip: 17 },
  'nano:client-total:react18': { min: 38, gzip: 17, brotli: 15 },
}

const retainedLocaleLayoutBase = '01c9aa9750c24e25f7bf0fa18e139b341108788b'
const retainedLocaleLayoutFingerprint = 'a37d0127310b4394723e5d2f328a6b7667a507b4c328658241e6eeaf59e38c71'
const retainedLocaleLayoutInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/retained-locale-document.md',
]
const retainedLocaleLayoutRows = {
  'full:dom/index:react19': { min: 14, gzip: 2, brotli: 40 },
  'full:dom/index:react18': { min: 14, gzip: 3, brotli: 2 },
  'full:dom/client:react19': { min: 69, gzip: 24 },
  'full:dom/client:react18': { min: 69, gzip: 22, brotli: 49 },
  'full:client-total:react19': { min: 69, gzip: 13 },
  'full:client-total:react18': { min: 69, gzip: 20, brotli: 31 },
  'default:dom/index:react19': { min: 14, gzip: 1 },
  'default:dom/index:react18': { min: 14, gzip: 1, brotli: 16 },
  'default:dom/client:react19': { min: 69, gzip: 12 },
  'default:dom/client:react18': { min: 69, gzip: 9 },
  'default:client-total:react19': { min: 69, gzip: 22, brotli: 77 },
  'default:client-total:react18': { min: 69, gzip: 12, brotli: 33 },
  'nano:dom/index:react19': { min: 14, gzip: 2, brotli: 47 },
  'nano:dom/index:react18': { min: 14, gzip: 2 },
  'nano:dom/client:react19': { min: 14, gzip: 3, brotli: 1 },
  'nano:dom/client:react18': { min: 14, gzip: 2 },
  'nano:client-total:react19': { min: 14, gzip: 2, brotli: 16 },
  'nano:client-total:react18': { min: 14, gzip: 2 },
}

const adjacentRootViewTransitionsBase = '99d5efbecd56494523c128c32ea2a3ebd86990b6'
const adjacentRootViewTransitionsFingerprint = 'f0b46a852a8347bece8cbcad0202bc34a1ada1a41c6a8bfa2c33f40480a6abab'
const adjacentRootViewTransitionsInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/animate-adjacent-root-transitions.md',
]
const adjacentRootViewTransitionsRows = {
  'full:dom/index:react19': { min: 25, gzip: 15, brotli: 13 },
  'full:dom/index:react18': { min: 25, gzip: 14, brotli: 21 },
  'full:dom/client:react19': { min: 25, gzip: 14 },
  'full:dom/client:react18': { min: 25, gzip: 13, brotli: 53 },
  'full:client-total:react19': { min: 25, gzip: 8, brotli: 112 },
  'full:client-total:react18': { min: 25, gzip: 8, brotli: 20 },
}

const formControlValueBase = '61248abb0c356670f6912e1d4cb3d8412fe0e100'
const formControlValueFingerprint = '483edaf378088b32c336308f3ca3a95c30853cfa2283a0728080cd1c1a926438'
const formControlValueInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/form-control-invalid-values.md',
]
const formControlValueRows = {
  'full:dom/index:react19': { min: 227, gzip: 83, brotli: 99 },
  'full:dom/index:react18': { min: 227, gzip: 82, brotli: 110 },
  'full:dom/client:react19': { min: 221, gzip: 66, brotli: 59 },
  'full:dom/client:react18': { min: 221, gzip: 69, brotli: 4 },
  'full:client-total:react19': { min: 227, gzip: 68, brotli: 132 },
  'full:client-total:react18': { min: 227, gzip: 65, brotli: 92 },
  'default:dom/index:react19': { min: 225, gzip: 72, brotli: 39 },
  'default:dom/index:react18': { min: 225, gzip: 71, brotli: 23 },
  'default:dom/client:react19': { min: 227, gzip: 76, brotli: 93 },
  'default:dom/client:react18': { min: 227, gzip: 77, brotli: 88 },
  'default:client-total:react19': { min: 227, gzip: 77, brotli: 46 },
  'default:client-total:react18': { min: 227, gzip: 73, brotli: 69 },
  'nano:dom/index:react19': { min: 219, gzip: 80, brotli: 69 },
  'nano:dom/index:react18': { min: 219, gzip: 78 },
  'nano:dom/client:react19': { min: 213, gzip: 71, brotli: 60 },
  'nano:dom/client:react18': { min: 213, gzip: 71, brotli: 64 },
  'nano:client-total:react19': { min: 220, gzip: 71, brotli: 53 },
  'nano:client-total:react18': { min: 220, gzip: 65, brotli: 63 },
}

const optionValueBase = '52a9087da0d093446dc7f9398d582aef501315cf'
const optionValueFingerprint = 'a45e4b9c58fb61dcde618e3924780d8ea8d292311316a37ac111f50f7204a72a'
const optionValueInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/option-value-attributes.md',
]
const optionValueRows = {
  'full:dom/index:react19': { min: 123, gzip: 29, brotli: 17 },
  'full:dom/index:react18': { min: 123, gzip: 28, brotli: 10 },
  'full:dom/client:react19': { min: 123, gzip: 33, brotli: 42 },
  'full:dom/client:react18': { min: 123, gzip: 32, brotli: 75 },
  'full:server/index:react19': { min: 134, gzip: 34, brotli: 36 },
  'full:server/index:react18': { min: 134, gzip: 36, brotli: 20 },
  'full:client-total:react19': { min: 123, gzip: 38, brotli: 10 },
  'full:client-total:react18': { min: 123, gzip: 35 },
  'default:dom/index:react19': { min: 123, gzip: 31, brotli: 59 },
  'default:dom/index:react18': { min: 123, gzip: 31, brotli: 23 },
  'default:dom/client:react19': { min: 123, gzip: 31, brotli: 1 },
  'default:dom/client:react18': { min: 123, gzip: 34, brotli: 21 },
  'default:server/index:react19': { min: 134, gzip: 34, brotli: 36 },
  'default:server/index:react18': { min: 134, gzip: 36, brotli: 20 },
  'default:client-total:react19': { min: 125, gzip: 47, brotli: 67 },
  'default:client-total:react18': { min: 125, gzip: 51, brotli: 31 },
  'nano:dom/index:react19': { min: 107, gzip: 26, brotli: 21 },
  'nano:dom/index:react18': { min: 107, gzip: 26, brotli: 34 },
  'nano:dom/client:react19': { min: 107, gzip: 32, brotli: 26 },
  'nano:dom/client:react18': { min: 107, gzip: 31, brotli: 29 },
  'nano:server/index:react19': { min: 134, gzip: 34, brotli: 36 },
  'nano:server/index:react18': { min: 134, gzip: 36, brotli: 20 },
  'nano:client-total:react19': { min: 107, gzip: 28, brotli: 95 },
  'nano:client-total:react18': { min: 107, gzip: 28, brotli: 85 },
}

const rootPromiseRetryBase = '51420ac21ad0af9370107c2d05d7dab001298ce1'
const rootPromiseRetryFingerprint = 'bb968549d9a90462954a81566fac3424996b8fede259f58f6738c598d78dcf8c'
const rootPromiseRetryInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/limit-root-promise-retries.md',
]
const rootPromiseRetryRows = {
  'full:dom/index:react19': { min: 277, gzip: 105, brotli: 148 },
  'full:dom/index:react18': { min: 277, gzip: 106, brotli: 110 },
  'full:dom/client:react19': { min: 283, gzip: 123, brotli: 129 },
  'full:dom/client:react18': { min: 283, gzip: 122, brotli: 27 },
  'full:client-total:react19': { min: 277, gzip: 112, brotli: 69 },
  'full:client-total:react18': { min: 277, gzip: 117, brotli: 126 },
  'default:dom/index:react19': { min: 277, gzip: 115, brotli: 91 },
  'default:dom/index:react18': { min: 277, gzip: 115, brotli: 129 },
  'default:dom/client:react19': { min: 283, gzip: 97, brotli: 86 },
  'default:dom/client:react18': { min: 283, gzip: 96, brotli: 95 },
  'default:client-total:react19': { min: 275, gzip: 104, brotli: 127 },
  'default:client-total:react18': { min: 275, gzip: 115, brotli: 76 },
  'nano:dom/index:react19': { min: 264, gzip: 104, brotli: 94 },
  'nano:dom/index:react18': { min: 264, gzip: 103, brotli: 105 },
  'nano:dom/client:react19': { min: 264, gzip: 90, brotli: 103 },
  'nano:dom/client:react18': { min: 264, gzip: 92, brotli: 86 },
  'nano:client-total:react19': { min: 264, gzip: 106, brotli: 34 },
  'nano:client-total:react18': { min: 264, gzip: 105, brotli: 40 },
}

const incompleteReactStreamBase = 'b43ab8bab5ac2048a0b807b05219cd991fcd88fe'
const incompleteReactStreamFingerprint = 'f9c2fb033567dcb0166561f2c1c36e9f67a840432b2cb86d06b9f4c4d7579187'
const incompleteReactStreamInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/recover-incomplete-react-stream.md',
]
const incompleteReactStreamRows = {
  'full:dom/client:react19': { min: 392, gzip: 138, brotli: 96 },
  'full:dom/client:react18': { min: 392, gzip: 138, brotli: 190 },
  'full:client-total:react19': { min: 392, gzip: 140, brotli: 110 },
  'full:client-total:react18': { min: 392, gzip: 141, brotli: 112 },
  'default:dom/client:react19': { min: 392, gzip: 142, brotli: 120 },
  'default:dom/client:react18': { min: 392, gzip: 138, brotli: 129 },
  'default:client-total:react19': { min: 392, gzip: 154, brotli: 114 },
  'default:client-total:react18': { min: 392, gzip: 157, brotli: 204 },
}

const steadySuspensePrimaryBase = '0d9c068c59fa0d5a300263243606b792862a556b'
const steadySuspensePrimaryFingerprint = '9c057e81f2a606124357942b00998f00647716db56dc6dad5c9acdf33bd4f354'
const steadySuspensePrimaryInputs = [
  'packages/redact/src',
  'packages/redact/package.json',
  'scripts/build.mjs',
  'scripts/measure-size.mjs',
  'scripts/test-react-compatibility-size.mjs',
  'pnpm-lock.yaml',
  '.nvmrc',
  '.changeset/steady-suspense-primary.md',
]
const steadySuspensePrimaryRows = {
  'full:dom/index:react19': { min: 32, gzip: 14 },
  'full:dom/index:react18': { min: 32, gzip: 13, brotli: 19 },
  'full:dom/client:react19': { min: 161, gzip: 52, brotli: 73 },
  'full:dom/client:react18': { min: 161, gzip: 53, brotli: 9 },
  'full:client-total:react19': { min: 161, gzip: 59, brotli: 73 },
  'full:client-total:react18': { min: 161, gzip: 51, brotli: 8 },
  'default:dom/index:react19': { min: 32, gzip: 16, brotli: 10 },
  'default:dom/index:react18': { min: 32, gzip: 16 },
  'default:dom/client:react19': { min: 161, gzip: 60, brotli: 68 },
  'default:dom/client:react18': { min: 161, gzip: 63, brotli: 49 },
  'default:client-total:react19': { min: 161, gzip: 47, brotli: 51 },
  'default:client-total:react18': { min: 161, gzip: 43, brotli: 7 },
}

export function compatibilitySizeAllowance(base, row, metric) {
  if (metric !== 'min' && metric !== 'gzip' && metric !== 'brotli') return 0
  if (base === steadySuspensePrimaryBase &&
      fingerprintInputs(steadySuspensePrimaryInputs, new URL('../', import.meta.url)) === steadySuspensePrimaryFingerprint) {
    return steadySuspensePrimaryRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === incompleteReactStreamBase &&
      fingerprintInputs(incompleteReactStreamInputs, new URL('../', import.meta.url)) === incompleteReactStreamFingerprint) {
    return incompleteReactStreamRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === rootPromiseRetryBase &&
      fingerprintInputs(rootPromiseRetryInputs, new URL('../', import.meta.url)) === rootPromiseRetryFingerprint) {
    return rootPromiseRetryRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === svgGradientStopBase &&
      fingerprintInputs(svgGradientStopInputs, new URL('../', import.meta.url)) === svgGradientStopFingerprint) {
    return svgGradientStopRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === retainedLocaleLayoutBase &&
      fingerprintInputs(retainedLocaleLayoutInputs, new URL('../', import.meta.url)) === retainedLocaleLayoutFingerprint) {
    return retainedLocaleLayoutRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === optionValueBase &&
      fingerprintInputs(optionValueInputs, new URL('../', import.meta.url)) === optionValueFingerprint) {
    return optionValueRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === formControlValueBase &&
      fingerprintInputs(formControlValueInputs, new URL('../', import.meta.url)) === formControlValueFingerprint) {
    return formControlValueRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === adjacentRootViewTransitionsBase &&
      fingerprintInputs(adjacentRootViewTransitionsInputs, new URL('../', import.meta.url)) === adjacentRootViewTransitionsFingerprint) {
    return adjacentRootViewTransitionsRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === customFormResetMethodsBase &&
      fingerprintInputs(customFormResetMethodsInputs, new URL('../', import.meta.url)) === customFormResetMethodsFingerprint) {
    return customFormResetMethodsRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === forwardRefPropsIdentityBase &&
      fingerprintInputs(forwardRefPropsIdentityInputs, new URL('../', import.meta.url)) === forwardRefPropsIdentityFingerprint) {
    return forwardRefPropsIdentityRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === annotatedServerErrorBase &&
      fingerprintInputs(annotatedServerErrorInputs, new URL('../', import.meta.url)) === annotatedServerErrorFingerprint) {
    return annotatedServerErrorRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === inputCheckedCoercionBase &&
      fingerprintInputs(inputCheckedCoercionInputs, new URL('../', import.meta.url)) === inputCheckedCoercionFingerprint) {
    return inputCheckedCoercionRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === activityDisplayPropertyBase &&
      fingerprintInputs(activityDisplayPropertyInputs, new URL('../', import.meta.url)) === activityDisplayPropertyFingerprint) {
    return activityDisplayPropertyRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === firefoxMouseGettersBase &&
      fingerprintInputs(firefoxMouseGettersInputs, new URL('../', import.meta.url)) === firefoxMouseGettersFingerprint) {
    return firefoxMouseGettersRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === activityRevealFallbackBase &&
      fingerprintInputs(activityRevealFallbackInputs, new URL('../', import.meta.url)) === activityRevealFallbackFingerprint) {
    return activityRevealFallbackRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === renderToStringSuspenseBase &&
      fingerprintInputs(renderToStringSuspenseInputs, new URL('../', import.meta.url)) === renderToStringSuspenseFingerprint) {
    return renderToStringSuspenseRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === pendingFallbackSuspendBase &&
      fingerprintInputs(pendingFallbackSuspendInputs, new URL('../', import.meta.url)) === pendingFallbackSuspendFingerprint) {
    return pendingFallbackSuspendRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === lateStreamRangeRetirementBase &&
      fingerprintInputs(lateStreamRangeRetirementInputs, new URL('../', import.meta.url)) === lateStreamRangeRetirementFingerprint) {
    return lateStreamRangeRetirementRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === deletedPendingRangesBase &&
      fingerprintInputs(deletedPendingRangesInputs, new URL('../', import.meta.url)) === deletedPendingRangesFingerprint) {
    return deletedPendingRangesRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === portalSiblingLinksBase &&
      fingerprintInputs(portalSiblingLinksInputs, new URL('../', import.meta.url)) === portalSiblingLinksFingerprint) {
    const value = portalSiblingLinksRows[[row.profile, row.entry, row.target].join(':')]?.[metric]
    return typeof value === 'number' ? value : 0
  }
  if (base === hostRemovalBase &&
      fingerprintInputs(hostRemovalInputs, new URL('../', import.meta.url)) === hostRemovalFingerprint) {
    const value = hostRemovalRows[[row.profile, row.entry, row.target].join(':')]?.[metric]
    return typeof value === 'number' ? value : 0
  }
  if (base === retiredMarkersBase &&
      fingerprintInputs(retiredMarkersInputs, new URL('../', import.meta.url)) === retiredMarkersFingerprint) {
    return retiredMarkersRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === suspendedTextBase &&
      fingerprintInputs(suspendedTextInputs, new URL('../', import.meta.url)) === suspendedTextFingerprint) {
    return suspendedTextRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === serverWrapperBase &&
      fingerprintInputs(serverWrapperInputs, new URL('../', import.meta.url)) === serverWrapperFingerprint) {
    return serverWrapperRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === transitionErrorBase &&
      fingerprintInputs(transitionErrorInputs, new URL('../', import.meta.url)) === transitionErrorFingerprint) {
    return transitionErrorRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === unnamedViewTransitionIdsBase &&
      fingerprintInputs(unnamedViewTransitionIdsInputs, new URL('../', import.meta.url)) === unnamedViewTransitionIdsFingerprint) {
    return unnamedViewTransitionIdsRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === commitEventBase &&
      fingerprintInputs(commitEventInputs, new URL('../', import.meta.url)) === commitEventFingerprint) {
    return commitEventRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === foreignObjectBase &&
      fingerprintInputs(foreignObjectInputs, new URL('../', import.meta.url)) === foreignObjectFingerprint) {
    return foreignObjectRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === nullishClassNameBase &&
      fingerprintInputs(nullishClassNameInputs, new URL('../', import.meta.url)) === nullishClassNameFingerprint) {
    return nullishClassNameRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === lazyMemoBase &&
      fingerprintInputs(lazyMemoInputs, new URL('../', import.meta.url)) === lazyMemoFingerprint) {
    return lazyMemoRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === emptyStyleSsrBase &&
      fingerprintInputs(emptyStyleSsrInputs, new URL('../', import.meta.url)) === emptyStyleSsrFingerprint) {
    return emptyStyleSsrRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === suspendedPortalBase &&
      fingerprintInputs(suspendedPortalInputs, new URL('../', import.meta.url)) === suspendedPortalFingerprint) {
    return suspendedPortalRows[[row.profile, row.entry, row.target].join(':')]?.[metric] ?? 0
  }
  if (base === hydrationAttributeBase &&
      fingerprintInputs(hydrationAttributeInputs, new URL('../', import.meta.url)) === hydrationAttributeFingerprint) {
    const limits = hydrationAttributeRows[[row.profile, row.entry, row.target].join(':')]
    return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
  }
  if (base === ownerDocumentBase &&
      fingerprintInputs(ownerDocumentInputs, new URL('../', import.meta.url)) === ownerDocumentFingerprint) {
    const limits = ownerDocumentRows[[row.profile, row.entry, row.target].join(':')]
    return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
  }
  if (base === deferredObjectBase &&
      fingerprintInputs(deferredObjectInputs, new URL('../', import.meta.url)) === deferredObjectFingerprint) {
    const limits = deferredObjectRows[[row.profile, row.entry, row.target].join(':')]
    return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
  }
  if (base === netZeroStoreBase &&
      fingerprintInputs(netZeroStoreInputs, new URL('../', import.meta.url)) === netZeroStoreFingerprint) {
    const limits = netZeroStoreRows[[row.profile, row.entry, row.target].join(':')]
    return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
  }
  if (base === customPropertySsrBase &&
      fingerprintInputs(customPropertySsrInputs, new URL('../', import.meta.url)) === customPropertySsrFingerprint) {
    const limits = customPropertySsrRows[[row.profile, row.entry, row.target].join(':')]
    return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
  }
  if (base === hydrationMismatchBase &&
      fingerprintInputs(hydrationMismatchInputs, new URL('../', import.meta.url)) === hydrationMismatchFingerprint) {
    const limits = hydrationMismatchRows[[row.profile, row.entry, row.target].join(':')]
    return limits && Object.hasOwn(limits, metric) ? limits[metric] : 0
  }
  const waitingSuspense = waitingSuspenseAllowance(base, row, metric, base === waitingSuspenseApproval.base ? waitingSuspenseFingerprint() : undefined)
  if (waitingSuspense) return waitingSuspense
  const staleContext = staleContextAllowance(base, row, metric, base === staleContextApproval.base ? staleContextFingerprint() : undefined)
  if (staleContext) return staleContext
  const shell = shellReleaseAllowance(base, row, metric, base === shellReleaseBase ? shellReleaseFingerprint() : undefined)
  if (shell) return shell
  const autofocus = autofocusAllowance(base, row, metric, base === autofocusApproval.base ? autofocusFingerprint() : undefined)
  if (autofocus) return autofocus
  const recovery = recoveryAllowance(base, row, metric,
    base === recoveryApproval.base ? recoveryFingerprint() : undefined)
  if (recovery) return recovery
  const hydration = hydrationSplitAllowance(base, row, metric,
    typeof hydrationSplitBases[base] === 'string' ? hydrationSplitFingerprint() : undefined)
  if (hydration) return hydration
  // Approved inline-metadata hydration fix, measured against the 0.2.2 base.
  if (base === '0c7274e17a3fade8396169bc6ed024903cd1252d' &&
      row.profile === 'full' && row.entry === 'client-total' &&
      row.target === 'react19' && metric === 'brotli') return 16
  if (base !== approvedBase) return 0
  const value = allowances[`${row.profile}:${row.entry}:${row.target}`]?.[metric]
  return typeof value === 'number' ? value : 0
}
