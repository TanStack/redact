import { Component, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

const failure = new Error('Style access failed')

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <b>Fallback</b> : this.props.children
  }
}

const poisonedStyle = {
  color: 'red',
  get padding(): string {
    throw failure
  },
}

it.each([true, false])('routes an existing host prop update failure with a boundary=%s', (withBoundary) => {
  const container = document.createElement('div')
  const caught: unknown[] = [], uncaught: unknown[] = []
  const root = createRoot(container, {
    onCaughtError: error => caught.push(error),
    onUncaughtError: error => uncaught.push(error),
  })
  function view(fail: boolean, key = 'original') {
    const child = <b style={fail ? poisonedStyle : { color: 'green' }}>Ready</b>
    return withBoundary ? <Boundary key={key}>{child}</Boundary> : child
  }
  try {
    flushSync(() => root.render(view(false)))
    expect(container.textContent).toBe('Ready')
    expect(() => flushSync(() => root.render(view(true)))).not.toThrow()
    expect(container.textContent).toBe(withBoundary ? 'Fallback' : '')
    expect(caught).toEqual(withBoundary ? [failure] : [])
    expect(uncaught).toEqual(withBoundary ? [] : [failure])
    flushSync(() => root.render(view(false, 'recovery')))
    expect(container.textContent).toBe('Ready')
  } finally {
    flushSync(() => root.unmount())
  }
})
