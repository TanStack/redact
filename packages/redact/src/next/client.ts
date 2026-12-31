import { createRoot, hydrateRoot as hydrate, type RootOptions } from '../dom/react-compatible-client'
import type { HydrateRootOptions } from '../dom/features/hydration/full'

export { createRoot }
export type { Root, RootOptions } from '../dom/react-compatible-client'

function isNavigationSignal(digest: string): boolean {
  return digest === 'NEXT_NOT_FOUND' ||
    /^NEXT_HTTP_ERROR_FALLBACK;(?:401|403|404)$/.test(digest) ||
    /^NEXT_REDIRECT;(?:push|replace)?;[^;]*(?:;(?:303|307|308);?)?$/.test(digest) ||
    /^NEXT_REDIRECT;(?:push|replace);.*;(?:303|307|308);$/s.test(digest)
}

export function hydrateRoot(container: Element | Document, children: any, options: RootOptions = {}) {
  const frameworkOptions: HydrateRootOptions = { ...options, handlesServerSuspenseDigest: isNavigationSignal }
  return hydrate(container, children, frameworkOptions)
}

export default { createRoot, hydrateRoot }
