import { afterEach, describe, expect, it } from 'vitest'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

const cleanups: Array<() => void> = []
afterEach(() => { for (const cleanup of cleanups.splice(0)) cleanup() })

describe('iterator children returned by a component', () => {
  it('can read context with use() while the iterator is consumed, like React', () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    cleanups.push(() => { flushSync(() => root.unmount()); container.remove() })
    const Context = React.createContext('default')
    function List(): any {
      return (function* () {
        yield <span key="a">{React.use(Context)}</span>
        yield <span key="b">!</span>
      })()
    }
    flushSync(() => root.render(<Context value="v1"><List /></Context>))
    expect(container.innerHTML).toBe('<span>v1</span><span>!</span>')
    flushSync(() => root.render(<Context value="v2"><List /></Context>))
    expect(container.innerHTML).toBe('<span>v2</span><span>!</span>')
  })
})
