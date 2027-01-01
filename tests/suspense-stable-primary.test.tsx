import { expect, test, vi } from 'vitest'
import { Component, createContext, Suspense, useContext, useState, type ReactNode } from '@tanstack/redact'
import { flushSync } from '@tanstack/redact/dom'
import { createRoot } from '@tanstack/redact/dom-client'

test('keeps a resolved Suspense tree stable while rendering pending work inside it', async () => {
  const Context = createContext('initial')
  let setLocal!: (count: number) => void
  let setPending!: (value: boolean) => void
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  let ready = false
  const rendered = vi.fn()

  class Unrelated extends Component {
    render() {
      rendered()
      return null
    }
  }

  function Reader() {
    const [count, set] = useState(0)
    setLocal = set
    return <output>{useContext(Context)}:{count}</output>
  }

  function AsyncChild() {
    const [pending, set] = useState(false)
    setPending = set
    if (pending && !ready) throw wait
    return <i>ready</i>
  }

  const primary = <><Unrelated /><Reader /><AsyncChild /></>
  const render = (value: string, frame: number) =>
    <Context.Provider value={value}>
      <section data-frame={frame}><Suspense fallback={<b>waiting</b>}>{primary}</Suspense></section>
    </Context.Provider>

  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() => root.render(render('initial', 0)))
    const output = container.querySelector('output')
    expect(output?.textContent).toBe('initial:0')
    expect(rendered).toHaveBeenCalledTimes(1)

    flushSync(() => root.render(render('initial', 1)))
    expect(container.querySelector('section')?.dataset.frame).toBe('1')
    expect(rendered).toHaveBeenCalledTimes(1)

    flushSync(() => root.render(render('changed', 2)))
    expect(output?.textContent).toBe('changed:0')

    flushSync(() => setLocal(1))
    expect(output?.textContent).toBe('changed:1')

    flushSync(() => setPending(true))
    expect(container.querySelector('b')?.textContent).toBe('waiting')
    flushSync(() => root.render(render('changed', 3)))
    expect(container.querySelector('b')?.textContent).toBe('waiting')

    ready = true
    release()
    await vi.waitFor(() => expect(container.querySelector('b')).toBeNull())
    expect(container.querySelector('output')).toBe(output)
    expect(output?.textContent).toBe('changed:1')
  } finally {
    root.unmount()
  }
})

test('uses the existing class error boundary when a stable primary has new context work', () => {
  const Context = createContext(false)
  class ErrorBoundary extends Component<{ children: ReactNode }, { caught: boolean }> {
    state = { caught: false }
    static getDerivedStateFromError() { return { caught: true } }
    render() { return this.state.caught ? <b>caught</b> : this.props.children }
  }
  function Reader() {
    if (useContext(Context)) throw new Error('child error')
    return <i>ready</i>
  }
  const primary = <ErrorBoundary><Reader /></ErrorBoundary>
  const render = (value: boolean) =>
    <Context.Provider value={value}><Suspense fallback={null}>{primary}</Suspense></Context.Provider>
  const container = document.createElement('div')
  const root = createRoot(container, { onCaughtError: vi.fn() })
  try {
    flushSync(() => root.render(render(false)))
    expect(container.textContent).toBe('ready')
    flushSync(() => root.render(render(true)))
    expect(container.textContent).toBe('caught')
  } finally {
    root.unmount()
  }
})

test('updates multiple nested Suspense branches during the same parent render', () => {
  const setters: Array<(value: number) => void> = []

  function Leaf({ index }: { index: number }) {
    const [value, setValue] = useState(0)
    setters[index] = setValue
    return <output>{value}</output>
  }

  const primary = <>
    <Suspense fallback={null}><Leaf index={0} /></Suspense>
    <Suspense fallback={null}><Leaf index={1} /></Suspense>
  </>
  const render = (frame: number) =>
    <section data-frame={frame}><Suspense fallback={null}>{primary}</Suspense></section>

  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() => root.render(render(0)))
    const outputs = [...container.querySelectorAll('output')]
    flushSync(() => {
      root.render(render(1))
      setters[0]!(1)
      setters[1]!(2)
    })
    expect(container.firstElementChild?.getAttribute('data-frame')).toBe('1')
    expect([...container.querySelectorAll('output')]).toEqual(outputs)
    expect(outputs.map(node => node.textContent)).toEqual(['1', '2'])
  } finally {
    root.unmount()
  }
})

// React 19.3.1 bails out on unchanged elements, so it leaves a native value
// set outside React alone here (checked against react-dom 19.3.1 for select,
// input, textarea and checkbox).
test('leaves an unchanged controlled select alone like React during an unchanged primary render', () => {
  const primary = (
    <select value="a" onChange={() => {}}>
      <option value="a">A</option>
      <option value="b">B</option>
    </select>
  )
  const render = (frame: number) =>
    <section data-frame={frame}><Suspense fallback={null}>{primary}</Suspense></section>

  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() => root.render(render(0)))
    const select = container.querySelector('select')!
    expect(select.value).toBe('a')
    select.value = 'b'
    flushSync(() => root.render(render(1)))
    expect(container.firstElementChild?.getAttribute('data-frame')).toBe('1')
    expect(select.value).toBe('b')
  } finally {
    root.unmount()
  }
})
