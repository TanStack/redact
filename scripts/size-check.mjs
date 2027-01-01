#!/usr/bin/env node
import { measureSizes } from './measure-size.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const nodeVersion = readFileSync(new URL('../.nvmrc', import.meta.url), 'utf8').trim()
assert.equal(process.versions.node, nodeVersion, `Size checks use Node ${nodeVersion} from .nvmrc so gzip measurements stay comparable. Run nvm use before pnpm size:check.`)
console.log(`Size toolchain: Node ${process.versions.node}, zlib ${process.versions.zlib}`)

// Base limits retain the pre-integration client totals and initial feature limits.
// Keep the built package under test, source-only checks missed baked-in dev code.
const BUDGETS = {
  'redact': 2793,
  'redact/jsx-runtime': 217,
  'redact/dom': 25543,
  'redact/dom-client': 25270,
  'redact/server': 8989,
  'client total': 28183,
  'client total (default Vite)': 23335,
  'redact/dom-client (activity=stub)': 24728,
  'redact/dom-client (fragmentRefs=stub)': 23091,
  'redact/dom-client (viewTransitions=stub)': 20434,
  'redact/dom-client (portal=stub)': 25235,
  'redact/dom-client (context=stub)': 24991,
  'redact/dom-client (suspense=stub)': 23752,
  'redact/dom-client (memo=stub)': 25175,
  'redact/dom-client (forwardRef=stub)': 25230,
  'redact/dom-client (lazy=stub)': 25266,
  'redact/dom-client (classComponents=stub)': 24803,
  'redact/dom-client (hydration=stub)': 22583,
  'redact/dom-client (nano)': 12652,
}


// User-approved persistent transition queue cost, [source, built] gzip bytes.
// Only this measured increment is allowed for individual entries. Both client
// totals keep their original hard limits now that the shared runtime fits again.
// Evidence: benchmarks/results/rd-queue-implementation/matched-{base,node}-size.txt
const QUEUE_SIZE_ALLOWANCE = {
  'redact/dom': [23, 13],
  'redact/dom-client': [15, 14],
  'redact/dom-client (activity=stub)': [14, 12],
  'redact/dom-client (fragmentRefs=stub)': [14, 9],
  'redact/dom-client (viewTransitions=stub)': [17, 18],
  'redact/dom-client (portal=stub)': [12, 12],
  'redact/dom-client (context=stub)': [12, 12],
  'redact/dom-client (memo=stub)': [13, 13],
  'redact/dom-client (forwardRef=stub)': [14, 14],
  'redact/dom-client (lazy=stub)': [14, 13],
  'redact/dom-client (classComponents=stub)': [14, 12],
  'redact/dom-client (hydration=stub)': [18, 18],
}

// Approved root-transition correctness cost on main 20f6dd6, [source, built].
// Only entries exceeding existing limits receive their measured increment.
const ROOT_TRANSITION_SIZE_ALLOWANCE = {
  'client total (default Vite)': [132, 111],
  'redact/dom-client (viewTransitions=stub)': [97, 81],
}

// Approved combined store/hydration correctness cost on main 89f2bfc.
const STORE_HYDRATION_SIZE_ALLOWANCE = {
  'redact/dom-client (hydration=stub)': [3, 0],
}

// Approved waiting Suspense boundary correctness cost on main 66b84cd, [source, built].
const WAITING_SUSPENSE_SIZE_ALLOWANCE = {
  'client total (default Vite)': [0, 16],
}

// Approved R10 cost for recovery from a Suspense hydration mismatch, [source, built].
const HYDRATION_MISMATCH_SIZE_ALLOWANCE = {
  'client total (default Vite)': [0, 1],
}

// Measured #144 net-zero store update cost, [source, built].
const NET_ZERO_STORE_SIZE_ALLOWANCE = {
  'client total (default Vite)': [22, 27],
  'redact/dom-client (viewTransitions=stub)': [12, 20],
}

// Measured #153 deferred render-object loop cost, [source, built].
const DEFERRED_OBJECT_SIZE_ALLOWANCE = {
  'client total (default Vite)': [11, 9],
  'redact/dom-client (activity=stub)': [2, 0],
  'redact/dom-client (viewTransitions=stub)': [11, 10],
}

// Measured hydration attribute retention cost, [source, built].
const HYDRATION_ATTRIBUTE_SIZE_ALLOWANCE = {
  'client total (default Vite)': [35, 45],
  'redact/dom-client (activity=stub)': [41, 44],
  'redact/dom-client (viewTransitions=stub)': [38, 47],
}

// Measured owner document node creation cost, [source, built].
const OWNER_DOCUMENT_SIZE_ALLOWANCE = {
  'client total (default Vite)': [1, 2],
  'redact/dom-client (activity=stub)': [2, 1],
  'redact/dom-client (viewTransitions=stub)': [2, 4],
}

// Measured suspended portal visibility cost, [source, built].
const SUSPENDED_PORTAL_SIZE_ALLOWANCE = {
  'client total (default Vite)': [44, 38],
  'redact/dom-client (activity=stub)': [22, 20],
  'redact/dom-client (fragmentRefs=stub)': [5, 0],
  'redact/dom-client (viewTransitions=stub)': [42, 42],
  'redact/dom-client (context=stub)': [12, 0],
}

// Measured empty SSR style cost, [source, built].
const EMPTY_STYLE_SIZE_ALLOWANCE = {
  'client total (default Vite)': [4, 6],
  'redact/dom-client (activity=stub)': [11, 8],
  'redact/dom-client (fragmentRefs=stub)': [12, 11],
  'redact/dom-client (viewTransitions=stub)': [10, 10],
  'redact/dom-client (context=stub)': [10, 6],
  'redact/server': [13, 9],
}

// Measured lazy memo cost, [source, built].
const LAZY_MEMO_SIZE_ALLOWANCE = {
  'client total (default Vite)': [6, 4],
  'redact/dom-client (activity=stub)': [3, 6],
  'redact/dom-client (fragmentRefs=stub)': [5, 5],
  'redact/dom-client (viewTransitions=stub)': [7, 7],
  'redact/dom-client (context=stub)': [5, 4],
}

// Measured nullish className cost, [source, built].
const NULLISH_CLASS_NAME_SIZE_ALLOWANCE = {
  'client total (default Vite)': [14, 14],
  'redact/dom-client (activity=stub)': [18, 13],
  'redact/dom-client (fragmentRefs=stub)': [15, 14],
  'redact/dom-client (viewTransitions=stub)': [15, 14],
  'redact/dom-client (context=stub)': [15, 14],
  'redact/dom-client (nano)': [13, 14],
}

// Measured foreignObject HTML namespace cost, [source, built].
const FOREIGN_OBJECT_SIZE_ALLOWANCE = {
  'client total (default Vite)': [5, 6],
  'redact/dom-client (activity=stub)': [14, 5],
  'redact/dom-client (fragmentRefs=stub)': [10, 9],
  'redact/dom-client (viewTransitions=stub)': [13, 15],
  'redact/dom-client (portal=stub)': [8, 0],
  'redact/dom-client (context=stub)': [21, 20],
  'redact/dom-client (forwardRef=stub)': [15, 2],
  'redact/dom-client (nano)': [11, 2],
}

// Measured DOM commit event cost, [source, built].
const COMMIT_EVENT_SIZE_ALLOWANCE = {
  'redact/dom-client': [27, 14],
  'client total': [37, 37],
  'client total (default Vite)': [40, 31],
  'redact/dom-client (activity=stub)': [25, 38],
  'redact/dom-client (fragmentRefs=stub)': [49, 46],
  'redact/dom-client (viewTransitions=stub)': [40, 34],
  'redact/dom-client (portal=stub)': [40, 33],
  'redact/dom-client (context=stub)': [13, 32],
  'redact/dom-client (memo=stub)': [29, 26],
  'redact/dom-client (forwardRef=stub)': [44, 46],
  'redact/dom-client (lazy=stub)': [18, 15],
  'redact/dom-client (nano)': [30, 40],
}

// Measured unnamed ViewTransition hydration ID cost, [source, built].
const UNNAMED_VIEW_TRANSITION_IDS_SIZE_ALLOWANCE = {
  'redact/dom-client': [33, 28],
  'client total': [23, 20],
  'client total (default Vite)': [10, 26],
  'redact/dom-client (activity=stub)': [29, 28],
  'redact/dom-client (fragmentRefs=stub)': [14, 16],
  'redact/dom-client (viewTransitions=stub)': [21, 28],
  'redact/dom-client (portal=stub)': [33, 32],
  'redact/dom-client (context=stub)': [33, 23],
  'redact/dom-client (memo=stub)': [27, 20],
  'redact/dom-client (forwardRef=stub)': [33, 20],
  'redact/dom-client (lazy=stub)': [30, 21],
  'redact/dom-client (nano)': [1, 2],
}

const TRANSITION_ERROR_SIZE_ALLOWANCE = {
  'redact/dom-client': [26, 39],
  'client total': [47, 43],
  'client total (default Vite)': [36, 32],
  'redact/dom-client (activity=stub)': [27, 28],
  'redact/dom-client (fragmentRefs=stub)': [31, 37],
  'redact/dom-client (viewTransitions=stub)': [30, 37],
  'redact/dom-client (portal=stub)': [25, 37],
  'redact/dom-client (context=stub)': [27, 31],
  'redact/dom-client (memo=stub)': [39, 42],
  'redact/dom-client (forwardRef=stub)': [40, 36],
  'redact/dom-client (lazy=stub)': [32, 37],
  'redact/dom-client (classComponents=stub)': [37, 26],
  'redact/dom-client (nano)': [25, 24],
}

// Measured cost of walking transparent server wrappers without recursion, [source, built].
const SERVER_WRAPPER_SIZE_ALLOWANCE = {
  'redact/server': [74, 75],
}

const SUSPENDED_TEXT_SIZE_ALLOWANCE = {
  'redact/dom-client': [41, 41],
  'client total': [41, 42],
  'client total (default Vite)': [46, 43],
  'redact/dom-client (activity=stub)': [38, 40],
  'redact/dom-client (fragmentRefs=stub)': [43, 40],
  'redact/dom-client (viewTransitions=stub)': [42, 41],
  'redact/dom-client (portal=stub)': [39, 40],
  'redact/dom-client (context=stub)': [44, 39],
  'redact/dom-client (memo=stub)': [43, 43],
  'redact/dom-client (forwardRef=stub)': [39, 42],
  'redact/dom-client (lazy=stub)': [39, 41],
  'redact/dom-client (classComponents=stub)': [38, 41],
}

const RETIRED_MARKERS_SIZE_ALLOWANCE = {
  'redact/dom-client': [19, 20],
  'client total': [19, 19],
  'client total (default Vite)': [20, 19],
  'redact/dom-client (activity=stub)': [16, 18],
  'redact/dom-client (fragmentRefs=stub)': [19, 19],
  'redact/dom-client (viewTransitions=stub)': [17, 18],
  'redact/dom-client (portal=stub)': [21, 19],
  'redact/dom-client (context=stub)': [14, 18],
  'redact/dom-client (memo=stub)': [17, 22],
  'redact/dom-client (forwardRef=stub)': [21, 19],
  'redact/dom-client (lazy=stub)': [21, 19],
  'redact/dom-client (classComponents=stub)': [21, 18],
}

// Measured browser gzip increases for #237.
const HOST_REMOVAL_SIZE_ALLOWANCE = {
  'redact/dom-client': [46, 44],
  'client total': [48, 44],
  'client total (default Vite)': [53, 60],
  'redact/dom-client (activity=stub)': [51, 47],
  'redact/dom-client (fragmentRefs=stub)': [59, 69],
  'redact/dom-client (viewTransitions=stub)': [58, 54],
  'redact/dom-client (portal=stub)': [46, 43],
  'redact/dom-client (context=stub)': [60, 62],
  'redact/dom-client (memo=stub)': [49, 45],
  'redact/dom-client (forwardRef=stub)': [44, 39],
  'redact/dom-client (lazy=stub)': [51, 48],
  'redact/dom-client (classComponents=stub)': [16, 21],
  'redact/dom-client (nano)': [28, 26],
}

// Measured gzip increases for #163 portal sibling ordering.
const PORTAL_SIBLING_LINKS_SIZE_ALLOWANCE = {
  'redact/dom-client': [68, 70],
  'client total': [67, 68],
  'client total (default Vite)': [68, 67],
  'redact/dom-client (activity=stub)': [65, 66],
  'redact/dom-client (fragmentRefs=stub)': [71, 64],
  'redact/dom-client (viewTransitions=stub)': [72, 66],
  'redact/dom-client (portal=stub)': [69, 70],
  'redact/dom-client (context=stub)': [60, 62],
  'redact/dom-client (memo=stub)': [67, 68],
  'redact/dom-client (forwardRef=stub)': [68, 71],
  'redact/dom-client (lazy=stub)': [69, 68],
  'redact/dom-client (classComponents=stub)': [74, 70],
  'redact/dom-client (nano)': [68, 72],
}

// Measured production gzip changes for the development hydration diagnostic.
const HYDRATION_EXTRA_ATTRIBUTES_SIZE_ALLOWANCE = {
  'redact/dom-client (fragmentRefs=stub)': [2, 1],
  'redact/dom-client (viewTransitions=stub)': [1, 2],
  'redact/dom-client (context=stub)': [2, 1],
  'redact/dom-client (classComponents=stub)': [4, 5],
  'redact/dom-client': [0, 2],
  'redact/dom-client (portal=stub)': [0, 1],
  'redact/dom-client (memo=stub)': [0, 2],
  'redact/dom-client (forwardRef=stub)': [0, 1],
  'redact/dom-client (lazy=stub)': [0, 2],
}

// Measured fixed caps for retiring removed streaming boundaries.
const DELETED_PENDING_RANGES_SIZE_ALLOWANCE = {
  'redact/dom-client': [118, 115],
  'redact/server': [24, 28],
  'client total': [115, 114],
  'client total (default Vite)': [117, 114],
  'redact/dom-client (activity=stub)': [118, 109],
  'redact/dom-client (fragmentRefs=stub)': [114, 114],
  'redact/dom-client (viewTransitions=stub)': [111, 115],
  'redact/dom-client (portal=stub)': [119, 117],
  'redact/dom-client (context=stub)': [115, 108],
  'redact/dom-client (memo=stub)': [112, 109],
  'redact/dom-client (forwardRef=stub)': [117, 116],
  'redact/dom-client (lazy=stub)': [114, 113],
  'redact/dom-client (classComponents=stub)': [114, 116],
  'redact/dom-client (hydration=stub)': [29, 34],
  'redact/dom-client (nano)': [54, 56],
}

// Measured fixed caps for retiring late server chunks after client rendering.
const LATE_STREAM_RANGE_RETIREMENT_SIZE_ALLOWANCE = {
  'redact/dom-client': [19, 23],
  'redact/server': [117, 115],
  'client total': [21, 19],
  'client total (default Vite)': [26, 23],
  'redact/dom-client (activity=stub)': [19, 20],
  'redact/dom-client (fragmentRefs=stub)': [18, 20],
  'redact/dom-client (viewTransitions=stub)': [29, 21],
  'redact/dom-client (portal=stub)': [20, 21],
  'redact/dom-client (context=stub)': [18, 18],
  'redact/dom-client (memo=stub)': [18, 20],
  'redact/dom-client (forwardRef=stub)': [19, 20],
  'redact/dom-client (lazy=stub)': [20, 21],
  'redact/dom-client (classComponents=stub)': [22, 21],
  'redact/dom-client (hydration=stub)': [19, 21],
}

// Measured fixed caps for retrying a hydrated pending fallback that suspends.
const PENDING_FALLBACK_SUSPEND_SIZE_ALLOWANCE = {
  'redact/dom-client': [11, 11],
  'client total': [6, 6],
  'client total (default Vite)': [9, 9],
  'redact/dom-client (activity=stub)': [9, 11],
  'redact/dom-client (fragmentRefs=stub)': [9, 9],
  'redact/dom-client (viewTransitions=stub)': [9, 8],
  'redact/dom-client (portal=stub)': [8, 11],
  'redact/dom-client (context=stub)': [9, 10],
  'redact/dom-client (memo=stub)': [8, 8],
  'redact/dom-client (forwardRef=stub)': [11, 14],
  'redact/dom-client (lazy=stub)': [11, 13],
  'redact/dom-client (classComponents=stub)': [10, 11],
  'redact/dom-client (hydration=stub)': [9, 10],
  'redact/dom-client (nano)': [7, 6],
}

const RENDER_TO_STRING_SUSPENSE_SIZE_ALLOWANCE = {
  'redact/dom-client': [5, 2],
  'redact/server': [8, 9],
  'client total': [2, 4],
  'client total (default Vite)': [4, 1],
  'redact/dom-client (activity=stub)': [2, 0],
  'redact/dom-client (viewTransitions=stub)': [2, 5],
  'redact/dom-client (portal=stub)': [5, 2],
  'redact/dom-client (context=stub)': [5, 1],
  'redact/dom-client (memo=stub)': [5, 3],
  'redact/dom-client (forwardRef=stub)': [4, 2],
  'redact/dom-client (lazy=stub)': [0, 5],
  'redact/dom-client (classComponents=stub)': [0, 7],
}

const ACTIVITY_REVEAL_FALLBACK_SIZE_ALLOWANCE = {
  'redact/dom-client (viewTransitions=stub)': [1, 0],
  'redact/dom-client (hydration=stub)': [1, 0],
  'redact/dom-client (context=stub)': [0, 2],
}

const FIREFOX_MOUSE_GETTERS_SIZE_ALLOWANCE = {
  'redact/dom-client': [23, 22],
  'client total': [21, 23],
  'client total (default Vite)': [22, 23],
  'redact/dom-client (activity=stub)': [25, 23],
  'redact/dom-client (fragmentRefs=stub)': [21, 21],
  'redact/dom-client (viewTransitions=stub)': [24, 22],
  'redact/dom-client (portal=stub)': [24, 23],
  'redact/dom-client (context=stub)': [22, 24],
  'redact/dom-client (memo=stub)': [23, 23],
  'redact/dom-client (forwardRef=stub)': [23, 24],
  'redact/dom-client (lazy=stub)': [22, 25],
  'redact/dom-client (classComponents=stub)': [22, 24],
  'redact/dom-client (hydration=stub)': [28, 27],
  'redact/dom-client (nano)': [27, 28],
}

const ACTIVITY_DISPLAY_PROPERTY_SIZE_ALLOWANCE = {
  'redact/dom-client': [18, 19],
  'client total': [21, 22],
  'client total (default Vite)': [22, 22],
  'redact/dom-client (fragmentRefs=stub)': [20, 21],
  'redact/dom-client (viewTransitions=stub)': [18, 19],
  'redact/dom-client (portal=stub)': [18, 18],
  'redact/dom-client (context=stub)': [18, 18],
  'redact/dom-client (memo=stub)': [18, 18],
  'redact/dom-client (forwardRef=stub)': [18, 18],
  'redact/dom-client (lazy=stub)': [18, 18],
  'redact/dom-client (classComponents=stub)': [16, 17],
  'redact/dom-client (hydration=stub)': [24, 22],
}

const INPUT_CHECKED_COERCION_SIZE_ALLOWANCE = {
  'redact/dom-client': [26, 14],
  'redact/server': [30, 28],
  'client total': [11, 12],
  'client total (default Vite)': [1, 12],
  'redact/dom-client (activity=stub)': [6, 9],
  'redact/dom-client (fragmentRefs=stub)': [13, 26],
  'redact/dom-client (viewTransitions=stub)': [12, 14],
  'redact/dom-client (portal=stub)': [26, 14],
  'redact/dom-client (context=stub)': [15, 20],
  'redact/dom-client (memo=stub)': [25, 14],
  'redact/dom-client (forwardRef=stub)': [1, 18],
  'redact/dom-client (lazy=stub)': [32, 12],
  'redact/dom-client (classComponents=stub)': [34, 20],
  'redact/dom-client (hydration=stub)': [10, 12],
  'redact/dom-client (nano)': [15, 10],
}

const ANNOTATED_SERVER_ERROR_SIZE_ALLOWANCE = {
  'redact/dom-client': [95, 101],
  'client total': [103, 97],
  'client total (default Vite)': [108, 107],
  'redact/dom-client (activity=stub)': [98, 98],
  'redact/dom-client (fragmentRefs=stub)': [99, 89],
  'redact/dom-client (viewTransitions=stub)': [103, 98],
  'redact/dom-client (portal=stub)': [96, 105],
  'redact/dom-client (context=stub)': [103, 103],
  'redact/dom-client (suspense=stub)': [37, 32],
  'redact/dom-client (memo=stub)': [99, 100],
  'redact/dom-client (forwardRef=stub)': [103, 112],
  'redact/dom-client (lazy=stub)': [100, 99],
  'redact/dom-client (classComponents=stub)': [101, 96],
}

// Measured built gzip changes for releasing detached development host metadata.
const DEV_HOST_METADATA_SIZE_ALLOWANCE = {
  'redact/dom-client': 1,
  'redact/dom-client (fragmentRefs=stub)': 1,
  'redact/dom-client (portal=stub)': 4,
}

// Measured ref-free forwardRef correctness costs, [source, built] gzip bytes.
const REF_FREE_FORWARD_REF_SIZE_ALLOWANCE = {
  'redact/dom-client': [24, 13],
  'client total': [11, 15],
  'client total (default Vite)': [13, 18],
  'redact/dom-client (activity=stub)': [19, 24],
  'redact/dom-client (fragmentRefs=stub)': [25, 20],
  'redact/dom-client (viewTransitions=stub)': [17, 14],
  'redact/dom-client (portal=stub)': [23, 11],
  'redact/dom-client (context=stub)': [23, 19],
  'redact/dom-client (memo=stub)': [23, 20],
  'redact/dom-client (lazy=stub)': [13, 20],
  'redact/dom-client (classComponents=stub)': [14, 24],
  'redact/dom-client (hydration=stub)': [20, 19],
}

// Measured form reset override correctness costs, [source, built] gzip bytes.
const CUSTOM_FORM_RESET_SIZE_ALLOWANCE = {
  'redact/dom-client': [47, 45],
  'client total': [42, 42],
  'client total (default Vite)': [50, 51],
  'redact/dom-client (activity=stub)': [47, 41],
  'redact/dom-client (fragmentRefs=stub)': [46, 43],
  'redact/dom-client (viewTransitions=stub)': [44, 45],
  'redact/dom-client (portal=stub)': [48, 45],
  'redact/dom-client (context=stub)': [46, 45],
  'redact/dom-client (memo=stub)': [43, 43],
  'redact/dom-client (forwardRef=stub)': [43, 44],
  'redact/dom-client (lazy=stub)': [46, 43],
  'redact/dom-client (classComponents=stub)': [49, 45],
  'redact/dom-client (hydration=stub)': [48, 45],
  'redact/dom-client (nano)': [41, 41],
}

// Measured adjacent root ViewTransition correctness costs, [source, built] gzip bytes.
const ADJACENT_ROOT_VIEW_SIZE_ALLOWANCE = {
  'redact/dom-client': [13, 14],
  'client total': [17, 19],
  'redact/dom-client (activity=stub)': [10, 11],
  'redact/dom-client (fragmentRefs=stub)': [11, 16],
  'redact/dom-client (portal=stub)': [13, 15],
  'redact/dom-client (context=stub)': [10, 11],
  'redact/dom-client (memo=stub)': [13, 14],
  'redact/dom-client (forwardRef=stub)': [13, 14],
  'redact/dom-client (lazy=stub)': [13, 14],
  'redact/dom-client (classComponents=stub)': [10, 9],
  'redact/dom-client (hydration=stub)': [12, 12],
}

// Measured retained locale layout correctness costs, [source, built] gzip bytes.
const RETAINED_LOCALE_LAYOUT_SIZE_ALLOWANCE = {
  'redact/dom-client': [13, 17],
  'client total': [33, 27],
  'client total (default Vite)': [33, 27],
  'redact/dom-client (activity=stub)': [3, 4],
  'redact/dom-client (fragmentRefs=stub)': [19, 27],
  'redact/dom-client (viewTransitions=stub)': [16, 30],
  'redact/dom-client (portal=stub)': [14, 15],
  'redact/dom-client (context=stub)': [28, 20],
  'redact/dom-client (memo=stub)': [21, 18],
  'redact/dom-client (forwardRef=stub)': [17, 11],
  'redact/dom-client (lazy=stub)': [21, 15],
  'redact/dom-client (classComponents=stub)': [16, 18],
  'redact/dom-client (hydration=stub)': [13, 16],
  'redact/dom-client (nano)': [2, 2],
}

// Measured SVG gradient stop correctness costs, [source, built] gzip bytes.
const SVG_GRADIENT_STOP_SIZE_ALLOWANCE = {
  'redact/dom-client': [17, 18],
  'redact/server': [15, 14],
  'client total': [16, 17],
  'client total (default Vite)': [18, 18],
  'redact/dom-client (activity=stub)': [19, 19],
  'redact/dom-client (fragmentRefs=stub)': [17, 18],
  'redact/dom-client (viewTransitions=stub)': [19, 20],
  'redact/dom-client (portal=stub)': [18, 19],
  'redact/dom-client (context=stub)': [17, 18],
  'redact/dom-client (memo=stub)': [19, 19],
  'redact/dom-client (forwardRef=stub)': [18, 15],
  'redact/dom-client (lazy=stub)': [17, 19],
  'redact/dom-client (classComponents=stub)': [17, 18],
  'redact/dom-client (hydration=stub)': [19, 17],
  'redact/dom-client (nano)': [20, 20],
}

// Measured form control value correctness costs, [source, built] gzip bytes.
const FORM_CONTROL_VALUE_SIZE_ALLOWANCE = {
  'redact/dom-client': [57, 74],
  'client total': [45, 57],
  'client total (default Vite)': [65, 73],
  'redact/dom-client (activity=stub)': [63, 66],
  'redact/dom-client (fragmentRefs=stub)': [78, 77],
  'redact/dom-client (viewTransitions=stub)': [64, 56],
  'redact/dom-client (portal=stub)': [52, 71],
  'redact/dom-client (context=stub)': [58, 59],
  'redact/dom-client (memo=stub)': [52, 74],
  'redact/dom-client (forwardRef=stub)': [73, 64],
  'redact/dom-client (lazy=stub)': [63, 73],
  'redact/dom-client (classComponents=stub)': [56, 61],
  'redact/dom-client (hydration=stub)': [63, 70],
  'redact/dom-client (nano)': [64, 67],
}

// Measured option value attribute correctness costs, [source, built] gzip bytes.
const OPTION_VALUE_SIZE_ALLOWANCE = {
  'redact/dom-client': [33, 35],
  'redact/server': [38, 42],
  'client total': [30, 31],
  'client total (default Vite)': [30, 30],
  'redact/dom-client (activity=stub)': [34, 31],
  'redact/dom-client (fragmentRefs=stub)': [37, 35],
  'redact/dom-client (viewTransitions=stub)': [33, 33],
  'redact/dom-client (portal=stub)': [32, 34],
  'redact/dom-client (context=stub)': [39, 35],
  'redact/dom-client (memo=stub)': [31, 30],
  'redact/dom-client (forwardRef=stub)': [33, 33],
  'redact/dom-client (lazy=stub)': [33, 32],
  'redact/dom-client (classComponents=stub)': [31, 34],
  'redact/dom-client (hydration=stub)': [30, 31],
  'redact/dom-client (nano)': [29, 29],
}

// Measured root promise retry correctness costs, [source, built] gzip bytes.
const ROOT_PROMISE_RETRY_SIZE_ALLOWANCE = {
  'redact/dom-client': [118, 115],
  'client total': [119, 127],
  'client total (default Vite)': [106, 99],
  'redact/dom-client (activity=stub)': [116, 115],
  'redact/dom-client (fragmentRefs=stub)': [110, 107],
  'redact/dom-client (viewTransitions=stub)': [122, 115],
  'redact/dom-client (portal=stub)': [115, 116],
  'redact/dom-client (context=stub)': [100, 120],
  'redact/dom-client (suspense=stub)': [80, 71],
  'redact/dom-client (memo=stub)': [114, 109],
  'redact/dom-client (forwardRef=stub)': [110, 127],
  'redact/dom-client (lazy=stub)': [110, 118],
  'redact/dom-client (classComponents=stub)': [124, 95],
  'redact/dom-client (hydration=stub)': [116, 103],
  'redact/dom-client (nano)': [116, 106],
}

// Measured incomplete React stream correctness costs, [source, built] gzip bytes.
const INCOMPLETE_REACT_STREAM_SIZE_ALLOWANCE = {
  'redact/dom-client': [122, 115],
  'client total': [147, 132],
  'client total (default Vite)': [147, 145],
  'redact/dom-client (activity=stub)': [114, 128],
  'redact/dom-client (fragmentRefs=stub)': [144, 142],
  'redact/dom-client (viewTransitions=stub)': [133, 128],
  'redact/dom-client (portal=stub)': [127, 114],
  'redact/dom-client (context=stub)': [123, 121],
  'redact/dom-client (memo=stub)': [139, 137],
  'redact/dom-client (forwardRef=stub)': [128, 123],
  'redact/dom-client (lazy=stub)': [132, 136],
  'redact/dom-client (classComponents=stub)': [119, 122],
  'redact/dom-client (hydration=stub)': [36, 41],
}

// Measured steady Suspense primary speedup costs, [source, built] gzip bytes.
const STEADY_SUSPENSE_PRIMARY_SIZE_ALLOWANCE = {
  'redact/dom-client': [62, 52],
  'client total': [67, 74],
  'client total (default Vite)': [71, 67],
  'redact/dom-client (activity=stub)': [73, 75],
  'redact/dom-client (fragmentRefs=stub)': [49, 52],
  'redact/dom-client (viewTransitions=stub)': [60, 63],
  'redact/dom-client (portal=stub)': [63, 55],
  'redact/dom-client (context=stub)': [74, 69],
  'redact/dom-client (memo=stub)': [59, 59],
  'redact/dom-client (forwardRef=stub)': [62, 56],
  'redact/dom-client (lazy=stub)': [58, 50],
  'redact/dom-client (classComponents=stub)': [56, 63],
  'redact/dom-client (hydration=stub)': [63, 56],
}

let failed = false
for (const tree of ['src', 'dist']) {
  for (const row of await measureSizes(tree)) {
    const baseBudget = BUDGETS[row.name]
    const netZeroStoreAllowance = NET_ZERO_STORE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const serverWrapperAllowance = SERVER_WRAPPER_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const devHostMetadataAllowance = tree === 'dist' ? DEV_HOST_METADATA_SIZE_ALLOWANCE[row.name] ?? 0 : 0
    const forwardRefAllowance = REF_FREE_FORWARD_REF_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const customFormResetAllowance = CUSTOM_FORM_RESET_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const adjacentRootViewAllowance = ADJACENT_ROOT_VIEW_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const formControlValueAllowance = FORM_CONTROL_VALUE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const optionValueAllowance = OPTION_VALUE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const retainedLocaleLayoutAllowance = RETAINED_LOCALE_LAYOUT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const svgGradientStopAllowance = SVG_GRADIENT_STOP_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const rootPromiseRetryAllowance = ROOT_PROMISE_RETRY_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const incompleteReactStreamAllowance = INCOMPLETE_REACT_STREAM_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0
    const budget = baseBudget === undefined ? undefined : baseBudget + netZeroStoreAllowance + (STEADY_SUSPENSE_PRIMARY_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + incompleteReactStreamAllowance + rootPromiseRetryAllowance + optionValueAllowance + formControlValueAllowance + svgGradientStopAllowance + retainedLocaleLayoutAllowance + adjacentRootViewAllowance + customFormResetAllowance + forwardRefAllowance + devHostMetadataAllowance + (ANNOTATED_SERVER_ERROR_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (INPUT_CHECKED_COERCION_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (ACTIVITY_DISPLAY_PROPERTY_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (FIREFOX_MOUSE_GETTERS_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (ACTIVITY_REVEAL_FALLBACK_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (RENDER_TO_STRING_SUSPENSE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (UNNAMED_VIEW_TRANSITION_IDS_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (COMMIT_EVENT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (FOREIGN_OBJECT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (NULLISH_CLASS_NAME_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (LAZY_MEMO_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (SUSPENDED_PORTAL_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (EMPTY_STYLE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (HYDRATION_ATTRIBUTE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (OWNER_DOCUMENT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (DEFERRED_OBJECT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (HYDRATION_MISMATCH_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (WAITING_SUSPENSE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (STORE_HYDRATION_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (ROOT_TRANSITION_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (QUEUE_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (TRANSITION_ERROR_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + serverWrapperAllowance + (SUSPENDED_TEXT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (RETIRED_MARKERS_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (HOST_REMOVAL_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (PORTAL_SIBLING_LINKS_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (HYDRATION_EXTRA_ATTRIBUTES_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (DELETED_PENDING_RANGES_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (LATE_STREAM_RANGE_RETIREMENT_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0) + (PENDING_FALLBACK_SUSPEND_SIZE_ALLOWANCE[row.name]?.[tree === 'src' ? 0 : 1] ?? 0)
    const ok = budget !== undefined && row.gz <= budget
    failed ||= !ok
    console.log(`${ok ? 'PASS' : 'FAIL'} ${tree} ${row.name}: ${row.gz} B gzip, budget ${budget ?? 'missing'}`)
  }
}
if (failed) {
  console.error('\nSize budget exceeded or missing. Review the measured cost before changing a budget.')
  process.exitCode = 1
} else console.log('\nAll source and built-package size budgets passed.')
