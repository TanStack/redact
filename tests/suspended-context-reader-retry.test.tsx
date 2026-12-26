import { act, createContext, memo, startTransition, Suspense, use, useContext, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

type Deferred = { promise: Promise<string>, resolve: (value: string) => void }

function store<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set: (next: T) => { value = next; listeners.forEach(listener => listener()) },
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  }
}

// A locale switcher on a router: the click updates the locale state in a
// transition, then the router commits the new route through its store.
it('re-renders a context reader whose provider change committed while its boundary was suspended', async () => {
  const container = document.createElement('div'), root = createRoot(container)
  const loads = new Map<string, Deferred>()
  // Like an i18n cache: each text starts its own load for a new locale.
  const load = (key: string): Promise<string> => {
    let entry = loads.get(key)
    if (!entry) {
      let resolve!: (value: string) => void
      const promise = new Promise<string>(yes => { resolve = yes })
      entry = { promise, resolve }
      loads.set(key, entry)
    }
    return entry.promise
  }
  const route = store('en')
  const Locale = createContext('en')
  let setLocale!: (locale: string) => void
  function Provider({ children }: { children: ReactNode }) {
    const [locale, set] = useState('en')
    setLocale = set
    return <Locale.Provider value={locale}>{children}</Locale.Provider>
  }
  // Context reader inside the boundary, rendered from stable JSX.
  function Body() {
    const locale = useContext(Locale)
    return <span>{locale === 'en' ? 'body-en' : use(load(`body-${locale}`))}</span>
  }
  // Store reader (the route), behind a memo like the router's Match/Outlet.
  function Page() {
    const locale = useSyncExternalStore(route.subscribe, route.get)
    return <p>{locale === 'en' ? 'page-en' : use(load(`page-${locale}`))}</p>
  }
  const Outlet = memo(() => <Page />)
  try {
    await act(() => root.render(
      <Provider>
        <Suspense fallback={<i>loading</i>}>
          <Body />
          <Outlet />
        </Suspense>
      </Provider>
    ))
    expect(container.textContent).toBe('body-enpage-en')
    // Held: the boundary's committed content suspends inside the transition.
    await act(() => startTransition(() => setLocale('fr')))
    expect(container.textContent).toBe('body-enpage-en')
    // The route update suspends urgently, so the boundary shows its fallback
    // and the held transition commits over it.
    await act(() => route.set('fr'))
    await act(async () => {
      for (const [key, { resolve }] of loads) resolve(key)
      await Promise.all([...loads.values()].map(entry => entry.promise))
    })
    expect(container.textContent).toBe('body-frpage-fr')
  } finally { await act(() => root.unmount()) }
})
