# @tanstack/redact

## 0.5.17

### Patch Changes

- Skip render work in a resolved Suspense boundary when its children stay the same. Pending state and context updates still render inside the boundary. ([#276](https://github.com/TanStack/redact/pull/276))

## 0.5.16

### Patch Changes

- Recover pending React Suspense boundaries on the client when the server response ends without revealing them. Explicitly postponed boundaries still wait for their continuation. ([#273](https://github.com/TanStack/redact/pull/273))

## 0.5.15

### Patch Changes

- Report repeated promise suspension outside a Suspense boundary instead of retrying forever on the client. ([#272](https://github.com/TanStack/redact/pull/272))

## 0.5.14

### Patch Changes

- Render a function or symbol `value` or `defaultValue` on inputs, textareas and single selects as an empty string, like React's client. Multiple selects now read values by index like React. A symbol used to throw and a function showed its source text. ([#230](https://github.com/TanStack/redact/pull/230))

- Keep option text as the fallback value when an option receives a function or symbol as its value, matching React on the client. Serialize boolean option values as text so they survive server rendering and hydration. ([#231](https://github.com/TanStack/redact/pull/231))

## 0.5.13

### Patch Changes

- Keep a ViewTransition animation when an update in another root is scheduled before the first transition starts. ([#245](https://github.com/TanStack/redact/pull/245))

- Keep the document visible when switching between retained root layouts in Next.js. Thanks to iliescumichele for the reproduction in #105. ([#268](https://github.com/TanStack/redact/pull/268))

- Keep SVG gradients' stop color and opacity on the server and in the browser. Thanks to saminnet and ilbertt for the report and fix suggestion in #42. ([#269](https://github.com/TanStack/redact/pull/269))

## 0.5.12

### Patch Changes

- Preserve props identity across local updates when a `forwardRef` component receives no ref, matching React and avoiding unnecessary effect reruns. ([#235](https://github.com/TanStack/redact/pull/235))

- Keep Next.js redirects with line breaks in the destination out of hydration error reports. ([#266](https://github.com/TanStack/redact/pull/266))

- Release development owner metadata when a DOM node is removed. ([#265](https://github.com/TanStack/redact/pull/265))

- Report errors from React's server renderer like React does when a Suspense boundary recovers on the client. ([#264](https://github.com/TanStack/redact/pull/264))

- Call a form's reset override after a successful action or a call to requestFormReset. ([#244](https://github.com/TanStack/redact/pull/244))

## 0.5.11

### Patch Changes

- Fix Activity crashing when it hides a portal node whose style only exposes a display property or a form with a field named `style`. ([#238](https://github.com/TanStack/redact/pull/238))

- Keep inputs unchecked when their initial checked value or controlled `checked` prop is a function or symbol, matching React. ([#239](https://github.com/TanStack/redact/pull/239))

## 0.5.10

### Patch Changes

- Show the inner Suspense fallback while a transition reveals a hidden Activity whose content is still loading. ([#248](https://github.com/TanStack/redact/pull/248))

- Synthetic events no longer read Firefox's deprecated `mozPressure` and `mozInputSource` getters, so handling a click in Firefox no longer logs deprecation warnings. ([#246](https://github.com/TanStack/redact/pull/246))

- Render a Suspense boundary on the client when it suspended during `renderToString`, as React does, instead of leaving its fallback on the page after hydration. ([#232](https://github.com/TanStack/redact/pull/232))

## 0.5.9

### Patch Changes

- Keep already mounted Suspense content when a late server chunk arrives, so it retains its state and effects. ([#240](https://github.com/TanStack/redact/pull/240))

- Remove opaque pending server ranges when their Suspense boundary is deleted and ignore obsolete reveal callbacks. ([#257](https://github.com/TanStack/redact/pull/257))

  Release pending reveal subscriptions with their boundary range and remove late transport segments whose boundary was deleted.

- Retry a hydrated pending Suspense fallback that suspends during an update instead of throwing an internal capture when no outer Suspense boundary exists. ([#261](https://github.com/TanStack/redact/pull/261))

## 0.5.8

### Patch Changes

- Report unexpected DOM attributes during development hydration without removing them or triggering recovery. Honor suppressHydrationWarning and preserve generated Server Action transport attributes. ([#255](https://github.com/TanStack/redact/pull/255))

## 0.5.7

### Patch Changes

- Keep React Aria collections working when their portal children reorder. ([#253](https://github.com/TanStack/redact/pull/253))

## 0.5.6

### Patch Changes

- Keep updates in other roots moving when removing a DOM node fails, and report the error to the nearest boundary or the affected root. ([#237](https://github.com/TanStack/redact/pull/237))

  Report each failed DOM removal to the same error boundary when several fail during one update.

## 0.5.5

### Patch Changes

- Remove server Suspense markers once the client takes over a boundary that failed on the server. ([#241](https://github.com/TanStack/redact/pull/241))

## 0.5.4

### Patch Changes

- Hide bare text children when an already visible Suspense boundary shows its fallback. Keep the text node so it can be restored when the content is ready. ([#234](https://github.com/TanStack/redact/pull/234))

- Fix server rendering running out of stack in deeply nested Fragment, StrictMode, and Profiler elements. ([#247](https://github.com/TanStack/redact/pull/247))

## 0.5.3

### Patch Changes

- Fix a render loop when an error boundary catches an error during a transition while a sibling suspends. ([#243](https://github.com/TanStack/redact/pull/243))

## 0.5.2

### Patch Changes

- Use React-compatible identifiers when the Vite plugin replaces only the browser runtime and hydrates native React server HTML. ([#218](https://github.com/TanStack/redact/pull/218))

- Create DOM nodes in the document that owns their parent, including when an update runs after a test removed the global document. ([#216](https://github.com/TanStack/redact/pull/216))

- Stop useDeferredValue from re-rendering forever when it receives an object created during render. ([#214](https://github.com/TanStack/redact/pull/214))

- Stop useSyncExternalStore from re-rendering forever when a store notifies and then returns to its committed snapshot. ([#212](https://github.com/TanStack/redact/pull/212))

- Hide portal elements while their Suspense boundary shows its fallback, and restore them when the content is ready. ([#219](https://github.com/TanStack/redact/pull/219))

- Render HTML children inside SVG foreignObject in the HTML namespace, including direct roots and portals, while keeping nested SVG elements in SVG. ([#224](https://github.com/TanStack/redact/pull/224))

- Keep server and client `useId` values in sync when hydrating an unnamed `ViewTransition`. ([#227](https://github.com/TanStack/redact/pull/227))

- Update a lazy memoized component when it and an ancestor subscribe to the same external store. ([#221](https://github.com/TanStack/redact/pull/221))

- On standard HTML elements, remove the `class` attribute when `className` is null or undefined instead of writing an empty `class=""`, so `[class]` selectors match the same elements as in React. ([#223](https://github.com/TanStack/redact/pull/223))

- Keep server DOM and pre-hydration input when ordinary attributes differ during hydration. Warn in development while preserving the server attribute values, matching React DOM. ([#217](https://github.com/TanStack/redact/pull/217))

- Match React by skipping blur handlers during DOM mutations. In Chrome, removing a focused input can otherwise run its `onBlur` handler during the same commit. ([#225](https://github.com/TanStack/redact/pull/225))

- Omit the server-rendered `style` attribute when no style property renders, and skip boolean and empty-string style values, as React does. On the client, boolean style values now clear the property instead of writing `true`. ([#220](https://github.com/TanStack/redact/pull/220))

## 0.5.1

### Patch Changes

- Server rendering no longer adds `px` to numeric CSS custom properties such as `style={{ '--h': 262 }}`, so they hydrate without a style mismatch, matching React. ([#207](https://github.com/TanStack/redact/pull/207))

- Show the fallback when a child suspends while a Suspense boundary client-renders after a hydration mismatch, instead of throwing a `RenderSuspenseCapture` out of `hydrateRoot` and leaving the boundary empty. ([#208](https://github.com/TanStack/redact/pull/208))

## 0.5.0

### Minor Changes

- Report TypeScript errors where code uses a feature that `redact()` disables. Set the new `dts` option to `true` to have the Vite plugin write `src/redact.gen.d.ts` under the Vite root when `src/` exists, or pass a path to write it somewhere else. It's off by default. The file references one declaration file per disabled feature. Each one merges into `@types/react` and `@types/react-dom`, so `<Suspense>`, `<Activity>`, context providers, `forwardRef()`, `lazy()` components, `createPortal()`, `hydrateRoot()`, and class lifecycle methods fail type-checking when their feature is off. Editors show `memo()` and `addTransitionType()` as deprecated when their feature is off. Your tsconfig must include the file. ([#56](https://github.com/TanStack/redact/pull/56))

### Patch Changes

- Show ready content again when nested Suspense boundaries wait at the same time, and hide the fallback of an inner boundary while its outer boundary waits. ([#203](https://github.com/TanStack/redact/pull/203))

  Apply `startTransition` updates of components that a waiting Suspense boundary hides, instead of losing them or repeating the update without end.

## 0.4.0

### Minor Changes

- Add a native Rsbuild 2 plugin for browser SPAs at `@tanstack/redact/rsbuild`. Register it in the Rsbuild plugins array to use the existing Redact presets, feature options, and React 18 compatibility. ([#175](https://github.com/TanStack/redact/pull/175))

### Patch Changes

- Export change event and base synthetic event types for typed React handlers. ([#180](https://github.com/TanStack/redact/pull/180))

- Close an attached pipeable stream destination when the server shell fails, including when the error callback pipes to the same destination. ([#172](https://github.com/TanStack/redact/pull/172))

- Allow the plain Redact Vite plugin to install alongside Cloudflare Vite plugin 2.0.0-beta.v.11 and document the optimizer setting required for native RSC in development. ([#169](https://github.com/TanStack/redact/pull/169))

- Keep queued child state and context updates working when a parent reuses JSX, and retain pending work inside its Suspense boundary. ([#133](https://github.com/TanStack/redact/pull/133))

- Re-render context readers inside a suspended Suspense boundary when a provider change commits before the boundary retries, instead of resolving the boundary with the old context value. ([#200](https://github.com/TanStack/redact/pull/200))

- Return typed Vite plugins from `redact()` instead of `any`. ([#188](https://github.com/TanStack/redact/pull/188))

- Skip Vite resolver calls for unrelated imports and skip the React 18 transform when the app uses React 19. ([#171](https://github.com/TanStack/redact/pull/171))

## 0.3.1

### Patch Changes

- Allow selecting client or SSR replacement independently while preserving native React in unselected environments and RSC. ([#148](https://github.com/TanStack/redact/pull/148))

  Accept native React element declarations without requiring their runtime-only protocol fields or legacy ref accessor.

## 0.3.0

### Minor Changes

- Add browser SPA plugins for Webpack and Rspack, with an Rsbuild setup guide. Share Vite feature selection and package resolution, retain exact aliases and package ownership, and adapt the selected runtime to React 18 when needed. ([#143](https://github.com/TanStack/redact/pull/143))

## 0.2.6

### Patch Changes

- Flush updates inside act even when the root already has a scheduled microtask. ([#135](https://github.com/TanStack/redact/pull/135))

- Release emitted shell buffers while streamed Suspense boundaries remain pending. ([#140](https://github.com/TanStack/redact/pull/140))

- Resolve React shims before package aliases so Storybook's docs addon can load the preview. ([#138](https://github.com/TanStack/redact/pull/138))

- Keep disabled Vite features on their stub implementations when development module IDs contain version queries. ([#138](https://github.com/TanStack/redact/pull/138))

## 0.2.5

### Patch Changes

- Bubble errors thrown during boundary recovery to an enclosing boundary and preserve hydrated Suspense marker placement. ([#109](https://github.com/TanStack/redact/pull/109))

- Focus newly mounted autoFocus form controls during the commit, before refs and layout effects. Preserve user focus while adopting server-rendered controls. ([#132](https://github.com/TanStack/redact/pull/132))

## 0.2.4

### Patch Changes

- Reduce completion bookkeeping for streamed Suspense boundaries while preserving abort, error and allReady behavior. ([#123](https://github.com/TanStack/redact/pull/123))

- Remove streamed Suspense hydration operations when hydration is disabled. ([#125](https://github.com/TanStack/redact/pull/125))

## 0.2.3

### Patch Changes

- Adopt server-rendered metadata that remains in the document body during hydration. This prevents React Router's production module-preload links from triggering body replacement and preserves the existing interactive DOM. ([#94](https://github.com/TanStack/redact/pull/94))

## 0.2.2

### Patch Changes

- Render bigint children in client and server output, preserve them during hydration, and use their full text when selecting an option by its default value. ([#95](https://github.com/TanStack/redact/pull/95))

- Run passive effect cleanup before new effects so overlay listeners hand off in the same order as React. ([#95](https://github.com/TanStack/redact/pull/95))

- Preserve browser changes to unchanged text, including document.title, while keeping later text updates attached to the current text node. ([#95](https://github.com/TanStack/redact/pull/95))

- Fix hydration loops when useSyncExternalStore reads different server and client snapshots. Keep queued store updates inside their active Suspense boundary. ([#95](https://github.com/TanStack/redact/pull/95))

- Preserve visible content and pending ownership when a root render suspends inside a transition. Keep urgent updates, retries, replacement transitions and unmount cancellation ordered correctly. ([#91](https://github.com/TanStack/redact/pull/91))

- Preserve matching server DOM when a component suspends during hydration. Retry at the root or nearest marked Suspense boundary, keep outside siblings interactive, and avoid committing unfinished effects. ([#95](https://github.com/TanStack/redact/pull/95))

## 0.2.1

### Patch Changes

- Add the development-only captureOwnerStack API to named and default React exports. Track creator stacks without requiring DevTools, fixing fully prefetched Next.js links with Cache Components. ([#76](https://github.com/TanStack/redact/pull/76))

- Apply class component default props during client and server rendering, including elements created by automatic JSX runtimes. Preserve explicit null values and caller-owned props. ([#76](https://github.com/TanStack/redact/pull/76))

- Reset React Compiler memo caches during Fast Refresh while preserving component state. ([#76](https://github.com/TanStack/redact/pull/76))

- Keep controlled text input and textarea change tracking in sync with values written by the renderer, so blur does not report the app's own value as user input. ([#76](https://github.com/TanStack/redact/pull/76))

- Preserve unkeyed sibling identity across conditional empty children so inputs retain their DOM, focus, and state. ([#76](https://github.com/TanStack/redact/pull/76))

- Preserve synthetic event values after dispatch and avoid resource-bearing probes during hydration. Keep canonical SVG attribute casing, support ES5 component subclasses, run class update callbacks after commit lifecycles, forward batchedUpdates callback arguments, and render synchronous server Suspense fallbacks while reporting boundary errors. ([#76](https://github.com/TanStack/redact/pull/76))

  Normalize SVG focus and CORS attribute names, clean up removed head children, preserve refreshed child positions, and report only errors from the retained streaming shell attempt.

- Declare the MIT license and include its full text in the published package. ([#76](https://github.com/TanStack/redact/pull/76))

- Use the Redact server renderer for browser-side react-dom/server imports in Next.js, including renderToStaticMarkup, while keeping Next server rendering on native React. ([#76](https://github.com/TanStack/redact/pull/76))

- Preserve the original uncaught render error in hosts without the optional reportError API. ([#76](https://github.com/TanStack/redact/pull/76))

- Detect React 18 in Vite consumers and adapt its element markers, context shapes, and version string at build time, without adding runtime version checks or increasing production bundles. React 19 runtime code stays unchanged. Add packed-package browser comparisons against React 18 and 19, plus a strict bundle-size comparison against the base branch. Concurrent features keep their synchronous behavior. Deprecated legacy ReactDOM roots are not included. ([#77](https://github.com/TanStack/redact/pull/77))

- Keep the last committed external-store selection through abandoned Suspense renders so equal selections retain their identity and do not rerun dependent effects. ([#76](https://github.com/TanStack/redact/pull/76))

- Put `useSyncExternalStoreWithSelector` on the default export. The Vite plugin aliases `use-sync-external-store/shim/with-selector` here, and zustand reads it as a CJS default import (`import shim from '...'; const { useSyncExternalStoreWithSelector } = shim`), so anything built on zustand's `useStoreWithEqualityFn`, React Flow, for one, threw `useSyncExternalStoreWithSelector is not a function`. ([#76](https://github.com/TanStack/redact/pull/76))

- Keep numeric scale, aspectRatio, and vendor-prefixed unitless styles valid in client rendering and server markup. Share style and boolean-attribute classification between renderers. ([#76](https://github.com/TanStack/redact/pull/76))

- Alias `use-sync-external-store/shim/index.js` and `use-sync-external-store/index.js` in the Vite plugin. Libraries such as react-aria import the explicit file subpath, which previously fell through to the raw CJS shim in dev and failed with "does not provide an export named 'useSyncExternalStore'". ([#76](https://github.com/TanStack/redact/pull/76))

## 0.2.0

### Minor Changes

- Add `withRedact` for Next.js 15.5 and 16.0 through 16.4 with Turbopack and Webpack. Keep native React for server rendering and Server Components while Redact renders in the browser. Support both routers, Cache Components, streamed Suspense, hydration IDs, async actions, forms, metadata, and Fast Refresh. ([#52](https://github.com/TanStack/redact/pull/52))

  Keep visible transitions independent of suspended hidden Activity trees, preserve retained DOM and effect lifecycles, and expose promised children in the public types. Keep action hooks and pending transition inspection working with React DevTools. Reduce shared runtime code so both the full client and default Vite client remain below their pre-integration bundle limits.

  Require complete packed-package compatibility checks across all pinned versions, three browser engines, development, production, standalone output, and static export before release publication. Reject prerelease and untested Next.js minor versions at configuration time.

  Correct Next 16.2 development cache detection through a version-scoped browser loader, preserving cached debug-channel replay without changing installed Next files.

- Add a Vinext browser adapter that keeps native React for SSR and Server Components. Resolve browser entries per Vite environment so server imports remain intact. ([#52](https://github.com/TanStack/redact/pull/52))

  Retain committed content during suspended transitions and deferred updates, rebase urgent and transition updates in source order, and preserve error boundaries and class callbacks. Preserve hydration, refs, controlled and uncontrolled form resets, and the existing bundle limits.

  Require paired native React and Redact verification from an unpatched npm install. Cover mixed App and Pages Router apps and separate Pages-only apps across Node, standalone output, static export, and local Workers in Chromium, Firefox, and WebKit. Use stable Cloudflare tooling and keep setup, browser, and completeness failures in the release gate.

  Ship maintained Vinext module-identity and Pages data corrections, plus an optional Cloudflare integration with the development evaluator fix. Keep native React controls on the same corrected platform. Validate development Flight timing bounds without suppressing real application errors. Upgrade the verification toolchain to the published Undici and fflate security fixes through standard dependency overrides.

### Patch Changes

- Flush renderer work and effects through the public act utility, including nested and awaited scopes, and preserve synchronous errors. Share the implementation with react-dom/test-utils. ([#52](https://github.com/TanStack/redact/pull/52))

  Correct pointer-capture event names, bubble focus and blur handlers, and accept native change events for text fields without repeating an input notification.

## 0.1.5

### Patch Changes

- Add development-only React DevTools support for component and hook inspection, editing props and state, owner and source lookup, warning attribution, error and Suspense controls, and commit profiling. Keep synchronous runtime behavior and remove the adapter entirely from production builds. ([#48](https://github.com/TanStack/redact/pull/48))

## 0.1.4

### Patch Changes

- Keep component and context provider ancestry when recovering from a hydration mismatch. Document recovery preserves the existing shell, root renders still update the full app, and abandoned effects are cleaned up. ([#40](https://github.com/TanStack/redact/pull/40))

## 0.1.3

### Patch Changes

- Support React Fast Refresh in development, preserving component state for compatible edits, remounting incompatible hook signatures, rerunning effects, and recovering from render errors. Works with the normal React Refresh transform used by `@vitejs/plugin-react`. ([#38](https://github.com/TanStack/redact/pull/38))

## 0.1.2

### Patch Changes

- Fix updates from undefined state so refs and layout effects commit correctly, including animated dialog cleanup. Match React's TypeScript overload for calling `useState()` without an initial value. Process pending parent updates before propagating context to prevent stale route matches during navigation. ([#33](https://github.com/TanStack/redact/pull/33))

## 0.1.1

### Patch Changes

- Support React 19's direct context provider syntax (`<Context value={value}>`) on the client and server, including hydration. `Context.Provider` is now the context itself, so switching between the two forms preserves component state. ([#29](https://github.com/TanStack/redact/pull/29))

  Keep `ref` in the props returned by `createElement` and `cloneElement`, including refs passed through function components and render-prop triggers. Cloning with an undefined ref preserves the original ref.

  Use explicit reserved-key checks when copying props. This also preserves own props named `constructor`, `toString`, or `hasOwnProperty`.

## 0.1.0

### Minor Changes

- Add React 19.3 APIs and improve runtime compatibility while keeping Redact's synchronous rendering contract. ([#24](https://github.com/TanStack/redact/pull/24))

  - Add state-preserving Activity boundaries, Fragment refs, browser rendering boundaries, and cache API compatibility. Native ViewTransition animation and transition types are experimental and opt-in through the Vite plugin.
  - Fix effect and ref ordering, retained Suspense and Activity updates, reducer queues, error boundaries, controlled inputs, hydration recovery, and document and ShadowRoot resource ownership.
  - Reduce unnecessary reconciliation and effect work, and harden server rendering, streaming, cancellation, and nonce handling.
  - Fix native ESM and declaration imports, shared dispatcher identity, environment-sensitive builds, and Vite feature selection in the published package.
  - Document measured bundle sizes, React performance comparisons, and the supported APIs and intentional synchronous downgrades in the README.

  Concurrent scheduling is still not implemented. Action and optimistic hooks retain their documented no-op behavior, and native animations remain disabled by default.

## 0.0.21

### Patch Changes

- Retire abandoned hydration trees before client recovery so old effects, subscriptions, refs, and class lifecycles cannot mount duplicate UI. Preserve the document shell and remove portals owned by the discarded tree. ([#22](https://github.com/TanStack/redact/pull/22))

## 0.0.20

### Patch Changes

- Preserve muted audio and video during hydration, and handle enumerated attribute values consistently across server rendering, hydration, and DOM updates. ([#20](https://github.com/TanStack/redact/pull/20))
