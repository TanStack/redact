import { expect, it, vi } from 'vitest'
import { Component, type ReactNode, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

it('records the disposition of two failed roots and one healthy root', async () => {
  const reported: string[] = []
  const synchronous: string[] = []
  const deferred: string[] = []
  const hosts = [document.createElement('div'), document.createElement('div'), document.createElement('div')] as const
  const roots = hosts.map(host => createRoot(host, {
    onUncaughtError(error) { reported.push((error as Error).message) },
  }))
  const dispatchers: Array<() => void> = []
  function Child({ index }: { index: number }) {
    const [updated, setUpdated] = useState(false)
    dispatchers[index] = () => setUpdated(true)
    return <main>{updated ? <i>updated</i> : <span>original</span>}</main>
  }
  flushSync(() => roots.forEach((root, index) => root.render(<Child index={index} />)))
  const failures = hosts.slice(0, 2).map((host, index) => (
    vi.spyOn(host.querySelector('main')!, 'removeChild')
      .mockImplementation(() => { throw new Error(index === 0 ? 'first root' : 'second root') })
  ))
  const schedule = globalThis.queueMicrotask
  const microtask = vi.spyOn(globalThis, 'queueMicrotask').mockImplementation(callback => {
    schedule(() => {
      try { callback() } catch (error) { deferred.push((error as Error).message) }
    })
  })
  try {
    try { flushSync(() => dispatchers.forEach(dispatch => dispatch())) }
    catch (error) { synchronous.push((error as Error).message) }
    await new Promise(resolve => setTimeout(resolve, 0))
    const healthy = hosts[2].textContent
    expect(healthy).toBe('updated')
    expect(hosts.slice(0, 2).map(host => host.textContent)).toEqual(['', ''])
    expect(synchronous).toEqual([])
    expect(reported).toEqual(['first root', 'second root'])
    expect(deferred).toEqual([])
  } finally {
    failures.forEach(failure => failure.mockRestore())
    microtask.mockRestore()
    flushSync(() => roots.forEach(root => root.unmount()))
  }
})

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <b>Caught</b> : this.props.children
  }
}

it('routes a deletion error to a boundary that stays mounted', () => {
  const host = document.createElement('div')
  const caught = vi.fn()
  const root = createRoot(host, { onCaughtError: caught })
  const error = new Error('Removal failed')
  const render = (showChild: boolean) => (
    <Boundary><main>{showChild && <span>Child</span>}</main></Boundary>
  )

  flushSync(() => root.render(render(true)))
  const removeChild = vi.spyOn(host.querySelector('main')!, 'removeChild')
    .mockImplementationOnce(() => { throw error })
  try {
    flushSync(() => root.render(render(false)))
    expect(host.textContent).toBe('Caught')
    expect(caught).toHaveBeenCalledTimes(1)
    expect(caught.mock.calls[0]?.[0]).toBe(error)
  } finally {
    removeChild.mockRestore()
    flushSync(() => root.unmount())
  }
})

it('reports each failed removal under a surviving error boundary', () => {
  const host = document.createElement('div')
  const caught = vi.fn()
  const didCatch = vi.fn()
  class TrackingBoundary extends Boundary {
    componentDidCatch = didCatch
  }
  const root = createRoot(host, { onCaughtError: caught })
  const errors = [new Error('First removal failed'), new Error('Second removal failed')]
  const render = (showChildren: boolean) => (
    <TrackingBoundary>
      <main>{showChildren && [<span key="first">First</span>, <span key="second">Second</span>]}</main>
    </TrackingBoundary>
  )

  flushSync(() => root.render(render(true)))
  const removeChild = vi.spyOn(host.querySelector('main')!, 'removeChild')
    .mockImplementationOnce(() => { throw errors[0] })
    .mockImplementationOnce(() => { throw errors[1] })
  try {
    flushSync(() => root.render(render(false)))
    expect(host.textContent).toBe('Caught')
    expect(caught.mock.calls.map(([error]) => error)).toEqual(errors)
    expect(didCatch.mock.calls.map(([error]) => error)).toEqual(errors)
  } finally {
    removeChild.mockRestore()
    flushSync(() => root.unmount())
  }
})
