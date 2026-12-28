import { expect, it, vi } from 'vitest'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

class Boundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? 'error fallback' : this.props.children
  }
}

it.each([false, true])('recovers a caught error when a sibling suspends in a transition (separate transitions: %s)', async separate => {
  const container = document.createElement('div')
  const failure = new Error('render failed')
  const caught: unknown[] = []
  const root = createRoot(container, { onCaughtError: error => caught.push(error) })
  let setFailing!: (value: boolean) => void
  let setLoading!: (value: boolean) => void
  let loaded = false
  let finishLoading!: () => void
  const loading = new Promise<void>(resolve => {
    finishLoading = () => {
      loaded = true
      resolve()
    }
  })

  function Failing() {
    const [failing, set] = React.useState(false)
    setFailing = set
    if (failing) throw failure
    return 'ready'
  }

  function Data() {
    const [waiting, set] = React.useState(false)
    setLoading = set
    if (!waiting) return ' old data'
    if (!loaded) throw loading
    return ' new data'
  }

  try {
    flushSync(() => root.render(
      <div>
        <Boundary><Failing /></Boundary>
        <React.Suspense fallback="loading"><Data /></React.Suspense>
      </div>,
    ))

    if (separate) {
      React.startTransition(() => setFailing(true))
      React.startTransition(() => setLoading(true))
    } else {
      React.startTransition(() => {
        setFailing(true)
        setLoading(true)
      })
    }

    await Promise.resolve()
    expect(container.textContent).toBe('ready old data')
    expect(caught).toEqual([])

    finishLoading()
    await loading
    await vi.waitFor(() => expect(container.textContent).toBe('error fallback new data'))
    expect(caught).toEqual([failure])
  } finally {
    flushSync(() => root.unmount())
  }
})

it('recovers at the enclosing boundary if the first error fallback also throws', async () => {
  const container = document.createElement('div')
  const fallbackError = new Error('fallback failed')
  const caught: unknown[] = []
  const root = createRoot(container, { onCaughtError: error => caught.push(error) })
  let fail!: () => void

  class BrokenBoundary extends Boundary {
    render() {
      if (this.state.failed) throw fallbackError
      return this.props.children
    }
  }

  function Child() {
    const [failed, setFailed] = React.useState(false)
    fail = () => setFailed(true)
    if (failed) throw new Error('child failed')
    return 'ready'
  }

  try {
    flushSync(() => root.render(
      <Boundary><BrokenBoundary><Child /></BrokenBoundary></Boundary>,
    ))
    React.startTransition(fail)
    await vi.waitFor(() => expect(container.textContent).toBe('error fallback'))
    expect(caught).toEqual([fallbackError])
  } finally {
    flushSync(() => root.unmount())
  }
})
