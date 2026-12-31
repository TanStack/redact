import { expect, it } from 'vitest'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

// Firefox logs a deprecation warning whenever MouseEvent.mozPressure or
// mozInputSource is read. React's synthetic events never read them.
it('does not read the deprecated Firefox mouse getters when creating a synthetic event', () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const reads: string[] = []
  let seen: any
  const root = createRoot(container)
  flushSync(() => root.render(<button onClick={(event: unknown) => { seen = event }}>go</button>))
  try {
    const native = new MouseEvent('click', { bubbles: true, clientX: 7 })
    for (const name of ['mozPressure', 'mozInputSource']) {
      Object.defineProperty(native, name, { enumerable: true, get() { reads.push(name); return 0 } })
    }
    Object.defineProperty(native, 'mozCustomDetail', { enumerable: true, value: 'kept' })
    container.querySelector('button')!.dispatchEvent(native)
    expect(seen.mozCustomDetail).toBe('kept')
    expect(seen.clientX).toBe(7)
    expect(seen.nativeEvent).toBe(native)
    expect(reads).toEqual([])
  } finally {
    root.unmount()
    container.remove()
  }
})
