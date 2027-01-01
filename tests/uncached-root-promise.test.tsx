import { expect, it } from 'vitest'
import { Component, forwardRef, memo, use, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

it.each(['returned', 'used'] as const)('reports an endlessly replaced %s promise at the root', async kind => {
  const container = document.createElement('div')
  const errors: unknown[] = []
  const root = createRoot(container, { onUncaughtError: error => errors.push(error) })
  let calls = 0
  function App() {
    if (++calls > 120) return <span>sentinel</span>
    const pending = Promise.resolve(<span>result</span>)
    return kind === 'used' ? use(pending) : pending
  }
  try {
    flushSync(() => root.render(<App />))
    await tick()
    expect(errors).toHaveLength(1)
    expect(container.textContent).not.toBe('sentinel')
  } finally {
    root.unmount()
  }
})

it('routes the retry error to a class boundary', async () => {
  const container = document.createElement('div')
  const errors: unknown[] = []
  const root = createRoot(container, { onCaughtError: error => errors.push(error) })
  let calls = 0
  class Boundary extends Component<{children?: ReactNode}, {failed: boolean}> {
    state = { failed: false }
    static getDerivedStateFromError() { return { failed: true } }
    render() { return this.state.failed ? 'caught' : this.props.children }
  }
  function App() {
    if (++calls > 120) return 'sentinel'
    return Promise.resolve('result')
  }
  try {
    flushSync(() => root.render(<Boundary><App /></Boundary>))
    await tick()
    expect(errors).toHaveLength(1)
    expect(container.textContent).toBe('caught')
  } finally {
    root.unmount()
  }
})

it('still retries a stable promise until it resolves', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  let resolve!: (value: string) => void
  const pending = new Promise<string>(done => { resolve = done })
  function App() { return use(pending) }
  try {
    flushSync(() => root.render(<App />))
    resolve('ready')
    await tick()
    expect(container.textContent).toBe('ready')
  } finally {
    root.unmount()
  }
})

it('lets a finite sequence of cached promises complete with no Suspense boundary', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const pending = Array.from({ length: 101 }, () => Promise.resolve('ready'))
  function App() {
    for (const promise of pending) use(promise)
    return 'complete'
  }
  try {
    flushSync(() => root.render(<App />))
    await tick()
    expect(container.textContent).toBe('complete')
  } finally {
    root.unmount()
  }
})

it.each(['plain', 'memo', 'memo-forward-ref'])('retries a %s child after a parent reuses its JSX', async wrapper => {
  const container = document.createElement('div')
  const root = createRoot(container)
  let resolve!: (value: string) => void
  const pending = new Promise<string>(done => { resolve = done })
  let suspend!: () => void
  function Child() {
    const [waiting, setWaiting] = useState(false)
    suspend = () => setWaiting(true)
    return waiting ? use(pending) : 'initial'
  }
  const Wrapped = wrapper === 'memo' ? memo(Child) : wrapper === 'memo-forward-ref' ? memo(forwardRef(Child)) : Child
  const child = <Wrapped />
  function Parent({ revision }: {revision: number}) {
    return <><span>{revision}</span>{child}</>
  }
  try {
    flushSync(() => root.render(<Parent revision={0} />))
    flushSync(suspend)
    flushSync(() => root.render(<Parent revision={1} />))
    resolve('ready')
    await tick()
    expect(container.textContent).toBe('1ready')
  } finally {
    root.unmount()
  }
})

it('lets externally instrumented pending promises finish after the retry limit', async () => {
  const container = document.createElement('div')
  const errors: unknown[] = []
  const root = createRoot(container, { onUncaughtError: error => errors.push(error) })
  const pending = Array.from({ length: 102 }, () => {
    let resolve!: (value: string) => void
    const promise = Object.assign(new Promise<string>(done => { resolve = done }), {
      status: 'pending',
      value: '',
    })
    return {
      promise,
      finish() {
        promise.status = 'fulfilled'
        promise.value = 'ready'
        resolve(promise.value)
      },
    }
  })
  function App() {
    for (const { promise } of pending) use(promise)
    return 'complete'
  }
  try {
    flushSync(() => root.render(<App />))
    for (const { finish } of pending) {
      finish()
      await tick()
    }
    expect(errors).toEqual([])
    expect(container.textContent).toBe('complete')
  } finally {
    root.unmount()
  }
})
