import { expect, it } from 'vitest'
import { memo, startTransition, Suspense, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

it.each(['direct', 'boundary', 'stable child', 'memo child', 'promise only'] as const)(
  'commits a fresh store snapshot after a suspended update (%s)',
  async mode => {
    const listeners = new Set<() => void>()
    let snapshot = 0
    let ready = false
    let resolve!: () => void
    const gate = new Promise<void>(done => { resolve = done })
    const observed: number[] = []
    const subscribe = (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    }
    const set = (value: number) => {
      snapshot = value
      for (const listener of listeners) listener()
    }
    function Field() {
      const value = useSyncExternalStore(subscribe, () => snapshot)
      observed.push(value)
      if (value === 1 && !ready) throw gate
      return <b>{value}</b>
    }
    const MemoField = memo(Field)
    const child = mode === 'memo child' ? <MemoField/> : <Field/>
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const render = (parent: string) => root.render(
      mode === 'boundary' ? <Suspense fallback="waiting">{child}</Suspense>
        : <div data-parent={parent}>{child}</div>,
    )
    try {
      flushSync(() => render('initial'))
      expect(container.textContent).toBe('0')
      flushSync(() => set(1))
      expect(observed).toContain(1)
      if (mode === 'stable child' || mode === 'memo child') {
        flushSync(() => render('updated'))
        expect(container.firstElementChild?.getAttribute('data-parent')).toBe('updated')
        expect(container.textContent).toBe('0')
      }
      flushSync(() => {
        if (mode !== 'promise only') {
          set(2)
          set(1)
        }
        ready = true
      })
      if (mode === 'promise only') resolve()
      await new Promise(done => setTimeout(done, 25))
      expect(container.textContent).toBe('1')
    } finally {
      resolve()
      root.unmount()
      container.remove()
    }
  },
)

it('commits a child store update while a skipped ancestor still suspends', async () => {
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }
  let snapshot = 0
  let suspend!: () => void
  const gate = new Promise<never>(() => {})
  function Child() {
    return <b>{useSyncExternalStore(subscribe, () => snapshot)}</b>
  }
  function Parent() {
    const [pending, setPending] = useState(false)
    suspend = () => setPending(true)
    if (pending) throw gate
    return <Child/>
  }
  const child = <Parent/>
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() => root.render(<div data-parent="initial">{child}</div>))
    expect(container.textContent).toBe('0')
    flushSync(suspend)
    flushSync(() => root.render(<div data-parent="updated">{child}</div>))
    expect(container.firstElementChild?.getAttribute('data-parent')).toBe('updated')
    startTransition(() => {
      snapshot = 1
      for (const listener of listeners) listener()
    })
    await new Promise(done => setTimeout(done, 0))
    expect(container.textContent).toBe('1')
  } finally {
    root.unmount()
  }
})
