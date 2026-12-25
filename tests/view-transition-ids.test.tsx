import { expect, it, vi } from 'vitest'
import { ViewTransition, useId, useState } from 'react'
import { hydrateRoot } from '../packages/redact/src/next/client'
import { flushSync } from 'react-dom'

it.each([undefined, 'auto', 'x', 'none'])('preserves native React IDs for ViewTransition name %s', name => {
  function Counter() {
    const id = useId()
    const [n, set] = useState(0)
    return <button id={id} onClick={() => set(n + 1)}>{`clicked ${n}${n ? ` ${id}` : ''}`}</button>
  }
  const container = document.createElement('div')
  const id = name === undefined || name === 'auto' ? '_R_1_' : '_R_0_'
  container.innerHTML = `<button id="${id}">clicked 0</button>`
  const button = container.firstElementChild!
  const errors = vi.fn()
  const tree = name === 'none' ? <Counter /> : <ViewTransition name={name}><Counter /></ViewTransition>
  const root = hydrateRoot(container, tree, { onRecoverableError: errors })
  expect(errors).not.toHaveBeenCalled()
  expect(container.firstElementChild).toBe(button)
  expect(button.id).toBe(id)
  flushSync(() => button.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  expect(button.textContent).toBe(`clicked 1 ${id}`)
  root.unmount()
})
