import { afterEach, expect, it } from 'vitest'
import { useSyncExternalStore, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
const cleanups: (() => void)[] = []
afterEach(() => {
  for (const f of cleanups.splice(0)) f()
})
function store<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: T) {
      if (!Object.is(value, next)) {
        value = next
        for (const f of listeners) f()
      }
    },
    subscribe(f: () => void) {
      listeners.add(f)
      return () => {
        listeners.delete(f)
      }
    },
  }
}
it('settles an inline ref that writes its node into an external store', () => {
  const s = store<HTMLInputElement | null>(null)
  let renders = 0,
    commits = 0
  const errors: unknown[] = []
  function Field() {
    if (++renders > 16) throw Error('external-store ref exceeded 16 renders')
    const node = useSyncExternalStore(s.subscribe, s.get)
    useLayoutEffect(() => {
      commits++
    })
    return (
      <input
        data-attached={String(node != null)}
        ref={(node: HTMLInputElement | null) => {
          s.set(node)
        }}
      />
    )
  }
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container, { onUncaughtError: (e) => errors.push(e) })
  cleanups.push(() => {
    flushSync(() => root.unmount())
    container.remove()
  })
  flushSync(() => root.render(<Field />))
  expect(errors).toEqual([])
  expect(container.querySelector('input')?.dataset.attached).toBe('true')
  expect(renders).toBeLessThanOrEqual(3)
  expect(commits).toBe(2)
})
it('preserves changed state and props alongside a net-zero store update', () => {
  const s = store(0)
  let set!: (v: number) => void
  let commits = 0
  function Field({ label }: { label: string }) {
    const snapshot = useSyncExternalStore(s.subscribe, s.get)
    const [state, update] = useState(0)
    set = update
    useLayoutEffect(() => {
      commits++
    })
    return (
      <b>
        {label}:{snapshot}:{state}
      </b>
    )
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  cleanups.push(() => flushSync(() => root.unmount()))
  flushSync(() => root.render(<Field label="a" />))
  flushSync(() => {
    s.set(1)
    s.set(0)
    set(2)
  })
  expect(container.textContent).toBe('a:0:2')
  flushSync(() => {
    s.set(1)
    s.set(0)
    root.render(<Field label="b" />)
  })
  expect(container.textContent).toBe('b:0:2')
  expect(commits).toBe(3)
})
it('keeps a changed second store and ignores net-zero notifications after unmount', () => {
  const a = store(0),
    b = store(0)
  let commits = 0
  function Field() {
    const av = useSyncExternalStore(a.subscribe, a.get),
      bv = useSyncExternalStore(b.subscribe, b.get)
    useLayoutEffect(() => {
      commits++
    })
    return (
      <b>
        {av}:{bv}
      </b>
    )
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  flushSync(() => root.render(<Field />))
  flushSync(() => {
    a.set(1)
    a.set(0)
    b.set(2)
  })
  expect(container.textContent).toBe('0:2')
  expect(commits).toBe(2)
  flushSync(() => {
    a.set(1)
    a.set(0)
  })
  expect(container.textContent).toBe('0:2')
  expect(commits).toBe(2)
  flushSync(() => root.unmount())
  flushSync(() => {
    a.set(1)
    b.set(3)
  })
  expect(container.textContent).toBe('')
})
