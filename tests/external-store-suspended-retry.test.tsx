import { expect, it } from 'vitest'
import { memo, Suspense, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

it.each(['direct', 'boundary', 'stable child', 'memo child'] as const)(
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
        set(2)
        set(1)
        ready = true
      })
      await new Promise(done => setTimeout(done, 25))
      expect(container.textContent).toBe('1')
    } finally {
      resolve()
      root.unmount()
      container.remove()
    }
  },
)
