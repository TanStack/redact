---
'@tanstack/redact': minor
---

Report TypeScript errors where code uses a feature that `redact()` disables. Set the new `dts` option to `true` to have the Vite plugin write `src/redact.gen.d.ts` under the Vite root when `src/` exists, or pass a path to write it somewhere else. It's off by default. The file references one declaration file per disabled feature. Each one merges into `@types/react` and `@types/react-dom`, so `<Suspense>`, `<Activity>`, context providers, `forwardRef()`, `lazy()` components, `createPortal()`, `hydrateRoot()`, and class lifecycle methods fail type-checking when their feature is off. Editors show `memo()` and `addTransitionType()` as deprecated when their feature is off. Your tsconfig must include the file.
