import { afterEach, expect, it, vi } from 'vitest'
import { Suspense, createContext, use, useContext, useLayoutEffect, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { renderToReadableStream } from 'react-dom/server'
import { BOUNDARY_REVEAL_RUNTIME } from '../packages/redact/src/server/bootstrap-script'

const cleanup: Array<() => void> = []
afterEach(() => {
  for (const dispose of cleanup.splice(0)) dispose()
  ;(window as any).$RE_stop?.()
  for (const name of ['$RH', '$RC', '$RL', '$RR', '$RB', '$RE_q', '$RE_stop']) delete (window as any)[name]
  vi.unstubAllGlobals()
})

it.each(['keep', 'replace', 'retarget', 'unmount'])('owns a pending stream range through %s and its late reveal', async action => {
  let ready = false, resolve!: () => void
  const pending = new Promise<void>(yes => { resolve = () => { ready = true; yes() } })
  const effect = vi.fn()
  function Child() {
    if (!ready) throw pending
    const [count, setCount] = useState(0)
    useLayoutEffect(effect, [])
    return <button onClick={() => setCount(n => n + 1)}>READY{count}</button>
  }
  const tree = <main><Suspense fallback={<i>LOADING</i>}><Child /></Suspense><em>STAYS</em></main>
  const stream = await renderToReadableStream(tree)
  const reader = stream.getReader()
  const shell = new TextDecoder().decode((await reader.read()).value)
  const container = document.createElement('div')
  container.innerHTML = shell
  document.body.append(container)
  cleanup.push(() => container.remove())
  for (const script of container.querySelectorAll('script')) new Function(script.textContent!)()
  const placeholder = container.querySelector('[id="B:0"]')!
  const root = hydrateRoot(container, tree)
  const sibling = container.querySelector('em')
  expect(Reflect.get(placeholder, '$RH')).toBeTypeOf('function')
  expect(container.querySelector('i')?.textContent).toBe('LOADING')
  if (action === 'replace') {
    flushSync(() => root.render(<main><strong>REPLACEMENT</strong><em>STAYS</em></main>))
    cleanup.push(() => root.unmount())
    expect(container.querySelector('em')).toBe(sibling)
  } else if (action === 'retarget') {
    flushSync(() => root.render(<main><Suspense fallback={<i>LOADING</i>}><strong>REPLACEMENT</strong></Suspense><em>STAYS</em></main>))
    cleanup.push(() => root.unmount())
    expect(container.querySelector('em')).toBe(sibling)
  } else if (action === 'unmount') flushSync(() => root.unmount())
  else cleanup.push(() => root.unmount())
  if (action !== 'keep') {
    expect(container.querySelector('i, template')).toBeNull()
    expect(Reflect.get(placeholder, '$RH')).not.toBeTypeOf('function')
  }
  resolve()
  let tail = ''
  for (;;) { const chunk = await reader.read(); if (chunk.done) break; tail += new TextDecoder().decode(chunk.value) }
  const transport = document.createElement('div')
  transport.innerHTML = tail
  document.body.append(transport)
  cleanup.push(() => transport.remove())
  const serverButton = transport.querySelector('button')
  for (const script of transport.querySelectorAll('script')) new Function(script.textContent!)()
  await Promise.resolve()
  expect(Reflect.get(placeholder, '$RH')).not.toBeTypeOf('function')
  expect(transport.querySelector('[id^="S:"]')).toBeNull()
  if (action === 'keep') {
    await vi.waitFor(() => expect(effect).toHaveBeenCalledTimes(1))
    expect(container.querySelector('button')).toBe(serverButton)
    flushSync(() => serverButton!.click())
    expect(serverButton!.textContent).toBe('READY1')
  } else {
    expect(effect).not.toHaveBeenCalled()
    expect(container.querySelector('button,i,template')).toBeNull()
    expect(container.querySelector('main')?.textContent ?? '').toBe(action === 'unmount' ? '' : 'REPLACEMENTSTAYS')
  }
})

it('does not retry a deleted pending boundary when its registered reveal callback fires', () => {
  let reveal!: () => void
  vi.stubGlobal('$RH', (_id: string, callback: () => void) => { reveal = callback })
  const container = document.createElement('div')
  container.innerHTML = '<!--$?0--><div id="B:0"><i>LOADING</i></div><!--/$-->'
  document.body.append(container)
  cleanup.push(() => container.remove())
  const effect = vi.fn()
  function Child() { effect(); return <b>READY</b> }
  const root = hydrateRoot(container, <Suspense fallback={<i>LOADING</i>}><Child /></Suspense>)
  flushSync(() => root.render(<strong>REPLACEMENT</strong>))
  reveal()
  expect(effect).not.toHaveBeenCalled()
  expect(container.innerHTML).toBe('<strong>REPLACEMENT</strong>')
  root.unmount()
})

it('does not let a retired subscription dispose a newer registration for the same boundary', () => {
  const container = document.createElement('div')
  container.innerHTML = '<div id="B:0"></div><div id="S:0"><b>ready</b></div>'
  document.body.append(container)
  cleanup.push(() => container.remove())
  const first = vi.fn(), second = vi.fn()
  new Function(BOUNDARY_REVEAL_RUNTIME)()
  const dispose = (window as any).$RH(0, first)
  ;(window as any).$RH(0, second)
  expect(dispose).toBeTypeOf('function')
  dispose()
  ;(window as any).$RC(0)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledTimes(1)
})

it('removes a late transport when its stylesheet fails after the boundary is deleted', async () => {
  const container = document.createElement('div')
  container.innerHTML = '<!--$?0--><div id="B:0"><i>LOADING</i></div><!--/$-->'
  document.body.append(container)
  cleanup.push(() => container.remove())
  new Function(BOUNDARY_REVEAL_RUNTIME)()
  const root = hydrateRoot(container, <Suspense fallback={<i>LOADING</i>}><b>READY</b></Suspense>)
  cleanup.push(() => root.unmount())

  const transport = document.createElement('div')
  transport.id = 'S:0'
  transport.hidden = true
  transport.textContent = 'READY'
  document.body.append(transport)
  cleanup.push(() => transport.remove())
  ;(window as any).$RL(0, [['/pending-boundary.css', 'default']])
  const stylesheet = document.head.querySelector('link[href="/pending-boundary.css"]')!
  expect(stylesheet).not.toBeNull()
  cleanup.push(() => stylesheet.remove())
  flushSync(() => root.render(<strong>REPLACEMENT</strong>))
  expect(document.getElementById('B:0')).toBeNull()
  stylesheet.dispatchEvent(new Event('error'))

  await Promise.resolve()
  await Promise.resolve()
  expect(transport.isConnected).toBe(false)
  expect(container.textContent).toBe('REPLACEMENT')
})

it.each([
  ['a changed fallback', <i>OLD</i>, <i>NEW</i>, 'NEW'],
  ['a new fallback root', <i>OLD</i>, <b>SPIN</b>, 'SPIN'],
  ['a fallback that was empty', null, <b>SPIN</b>, 'SPIN'],
] as const)('shows %s while a hydrated stream boundary is pending', async (_, before, after, text) => {
  const child = (() => { function Child(): any { throw new Promise(() => {}) } return <Child /> })()
  const tree = (fallback: any) => <main><Suspense fallback={fallback}>{child}</Suspense><em>STAYS</em></main>
  const stream = await renderToReadableStream(tree(before))
  const shell = new TextDecoder().decode((await stream.getReader().read()).value)
  const container = document.createElement('div')
  container.innerHTML = shell
  document.body.append(container)
  cleanup.push(() => container.remove())
  for (const script of container.querySelectorAll('script')) new Function(script.textContent!)()
  const root = hydrateRoot(container, tree(before), { onRecoverableError() {} })
  cleanup.push(() => root.unmount())
  flushSync(() => root.render(tree(after)))
  // React 19.3.1 client-renders the pending boundary and shows only the new fallback.
  expect(container.querySelector('main')?.textContent).toBe(text + 'STAYS')
})

it('releases a pending reveal when the boundary retargets to a child that throws', async () => {
  const child = (() => { function Child(): any { throw new Promise(() => {}) } return <Child /> })()
  function Broken(): any { throw new Error('broken') }
  const tree = (inner: any) => <main><Suspense fallback={<i>LOADING</i>}>{inner}</Suspense></main>
  const stream = await renderToReadableStream(tree(child))
  const shell = new TextDecoder().decode((await stream.getReader().read()).value)
  const container = document.createElement('div')
  container.innerHTML = shell
  document.body.append(container)
  cleanup.push(() => container.remove())
  for (const script of container.querySelectorAll('script')) new Function(script.textContent!)()
  const placeholder = container.querySelector('[id="B:0"]')!
  const uncaught = vi.fn()
  const root = hydrateRoot(container, tree(child), { onRecoverableError() {}, onUncaughtError: uncaught })
  expect(Reflect.get(placeholder, '$RH')).toBeTypeOf('function')
  flushSync(() => root.render(tree(<Broken />)))
  expect(uncaught).toHaveBeenCalled()
  root.unmount()
  expect(Reflect.get(placeholder, '$RH')).not.toBeTypeOf('function')
})

it.each(['context', 'state'] as const)('can update the root of a hydrated pending fallback through %s', async update => {
  const Theme = createContext(false)
  let show!: () => void
  function Fallback() {
    const visible = useContext(Theme)
    const [active, setActive] = useState(false)
    show = () => setActive(true)
    return visible || active ? <b>NEW</b> : null
  }
  let resolve!: () => void
  const pending = new Promise<void>(ready => { resolve = ready })
  function Child() {
    use(pending)
    return <strong>READY</strong>
  }
  const child = <Child />
  const fallback = <Fallback />
  const tree = (visible: boolean) =>
    <Theme.Provider value={visible}>
      <main><Suspense fallback={fallback}>{child}</Suspense><em>STAYS</em></main>
    </Theme.Provider>
  const stream = await renderToReadableStream(tree(false))
  const reader = stream.getReader()
  cleanup.push(() => { void reader.cancel() })
  const decoder = new TextDecoder()
  const shell = decoder.decode((await reader.read()).value)
  const container = document.createElement('div')
  container.innerHTML = shell
  document.body.append(container)
  cleanup.push(() => container.remove())
  for (const script of container.querySelectorAll('script')) new Function(script.textContent!)()
  const root = hydrateRoot(container, tree(false), { onRecoverableError() {} })
  cleanup.push(() => root.unmount())
  expect(container.querySelector('main')?.textContent).toBe('STAYS')
  flushSync(update === 'context' ? () => root.render(tree(true)) : show)
  expect(container.querySelector('main')?.textContent).toBe('NEWSTAYS')
  expect(container.querySelector('[id="B:0"] > b')?.textContent).toBe('NEW')

  resolve()
  let tail = ''
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) break
    tail += decoder.decode(chunk.value, { stream: true })
  }
  tail += decoder.decode()
  const transport = document.createElement('div')
  transport.innerHTML = tail
  document.body.append(transport)
  cleanup.push(() => transport.remove())
  for (const script of transport.querySelectorAll('script')) new Function(script.textContent!)()
  expect(container.querySelector('main')?.textContent).toBe('READYSTAYS')
  expect(container.querySelector('[id="B:0"]')).toBeNull()
})

it.each([false, true])('retries a hydrated pending fallback that suspends on a context update (outer Suspense: %s)', async outer => {
  const Theme = createContext(false)
  let ready = false, resolveFallback!: () => void
  const fallbackPending = new Promise<void>(yes => { resolveFallback = () => { ready = true; yes() } })
  function Fallback() {
    const next = useContext(Theme)
    if (next && !ready) use(fallbackPending)
    return <b>{next ? 'NEW' : 'OLD'}</b>
  }
  const pending = new Promise<void>(() => {})
  function Child() {
    use(pending)
    return <strong>READY</strong>
  }
  const child = <Child />
  const fallback = <Fallback />
  const inner = <main><Suspense fallback={fallback}>{child}</Suspense><em>STAYS</em></main>
  const tree = (next: boolean) =>
    <Theme.Provider value={next}>{outer ? <Suspense fallback={<u>OUTER</u>}>{inner}</Suspense> : inner}</Theme.Provider>
  const stream = await renderToReadableStream(tree(false))
  const reader = stream.getReader()
  cleanup.push(() => { void reader.cancel() })
  const container = document.createElement('div')
  container.innerHTML = new TextDecoder().decode((await reader.read()).value)
  document.body.append(container)
  cleanup.push(() => container.remove())
  for (const script of container.querySelectorAll('script')) new Function(script.textContent!)()
  const root = hydrateRoot(container, tree(false), { onRecoverableError() {} })
  cleanup.push(() => root.unmount())
  expect(container.querySelector('main')?.textContent).toBe('OLDSTAYS')
  flushSync(() => root.render(tree(true)))
  expect(container.querySelector('main b')?.textContent).toBe('OLD')
  resolveFallback()
  await vi.waitFor(() => expect(container.querySelector('main')?.textContent).toBe('NEWSTAYS'))
  // Without an outer boundary the server fallback range stays in place.
  if (!outer) expect(container.querySelector('[id="B:0"] > b')?.textContent).toBe('NEW')
})

it.each([false, true])('retries a hydrated pending fallback that suspends on its own state update (outer Suspense: %s)', async outer => {
  let ready = false, resolveFallback!: () => void
  const fallbackPending = new Promise<void>(yes => { resolveFallback = () => { ready = true; yes() } })
  let bump!: () => void
  function Fallback() {
    const [count, setCount] = useState(0)
    bump = () => setCount(1)
    if (count && !ready) use(fallbackPending)
    return <b>F{count}</b>
  }
  const pending = new Promise<void>(() => {})
  function Child() {
    use(pending)
    return <strong>READY</strong>
  }
  const inner = <main><Suspense fallback={<Fallback />}><Child /></Suspense><em>STAYS</em></main>
  const tree = outer ? <Suspense fallback={<u>OUTER</u>}>{inner}</Suspense> : inner
  const stream = await renderToReadableStream(tree)
  const reader = stream.getReader()
  cleanup.push(() => { void reader.cancel() })
  const container = document.createElement('div')
  container.innerHTML = new TextDecoder().decode((await reader.read()).value)
  document.body.append(container)
  cleanup.push(() => container.remove())
  for (const script of container.querySelectorAll('script')) new Function(script.textContent!)()
  const root = hydrateRoot(container, tree, { onRecoverableError() {} })
  cleanup.push(() => root.unmount())
  expect(container.querySelector('main')?.textContent).toBe('F0STAYS')
  flushSync(bump)
  resolveFallback()
  await vi.waitFor(() => expect(container.querySelector('main')?.textContent).toBe('F1STAYS'))
})
