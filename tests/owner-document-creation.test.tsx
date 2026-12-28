import { expect, it, vi } from 'vitest'
import { useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

it('creates host and text nodes in the realm that owns each container', () => {
  const frame = document.body.appendChild(document.createElement('iframe'))
  const target = frame.contentDocument!.body.appendChild(frame.contentDocument!.createElement('div'))
  const portal = document.body.appendChild(document.createElement('div'))
  const root = createRoot(target)
  const frameDoc = target.ownerDocument
  const hostCreate = vi.spyOn(frameDoc, 'createElement')
  const textCreate = vi.spyOn(frameDoc, 'createTextNode')
  try {
    flushSync(() => root.render(<main>child{createPortal(<b>portal</b>, portal)}</main>))
    expect(hostCreate).toHaveBeenCalledWith('main')
    expect(hostCreate).not.toHaveBeenCalledWith('b')
    expect(textCreate).toHaveBeenCalledWith('child')
    expect(textCreate).not.toHaveBeenCalledWith('portal')
    expect(target.textContent).toBe('child')
    expect(portal.textContent).toBe('portal')
  } finally {
    root.unmount()
    textCreate.mockRestore()
    hostCreate.mockRestore()
    frame.remove()
    portal.remove()
  }
})

it('can commit an already queued update when the ambient document is gone', async () => {
  const host = document.createElement('div')
  const root = createRoot(host)
  let update!: (next: boolean) => void
  function App() {
    const [next, set] = useState(false)
    update = set
    return next ? <main>next</main> : <b>initial</b>
  }
  flushSync(() => root.render(<App />))
  const ambient = Object.getOwnPropertyDescriptor(globalThis, 'document')!
  try {
    update(true)
    Object.defineProperty(globalThis, 'document', { configurable: true, value: undefined })
    await Promise.resolve()
    expect(host.innerHTML).toBe('<main>next</main>')
  } finally {
    Object.defineProperty(globalThis, 'document', ambient)
    root.unmount()
  }
})
