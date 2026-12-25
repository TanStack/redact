import { expect, it } from 'vitest'
import { startTransition, useState, useTransition } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>(yes => { resolve = yes })
  return { promise, resolve }
}
const tick = () => new Promise(resolve => setTimeout(resolve, 10))

// React 19.3.1 keeps updates made inside an async Action until the Action finishes.
it('holds updates from an async useTransition Action until it finishes', async () => {
  const work = deferred()
  let start!: (fn: () => Promise<void>) => void, setValue!: (value: number) => void
  function App() {
    const [pending, transition] = useTransition(), [value, set] = useState(0)
    start = transition; setValue = set
    return <b>{`${pending} ${value}`}</b>
  }
  const container = document.createElement('div'), root = createRoot(container)
  flushSync(() => root.render(<App />))
  start(async () => { setValue(1); await work.promise; startTransition(() => setValue(2)) })
  await tick()
  expect(container.textContent).toBe('true 0')
  work.resolve(); await tick(); await tick()
  expect(container.textContent).toBe('false 2')
  root.unmount()
})

it('keeps held Action updates while urgent updates render', async () => {
  const work = deferred()
  let setValue!: (value: number) => void, setOther!: (value: number) => void
  function App() {
    const [value, set] = useState(0), [other, setO] = useState(0)
    setValue = set; setOther = setO
    return <b>{`${value} ${other}`}</b>
  }
  const container = document.createElement('div'), root = createRoot(container)
  flushSync(() => root.render(<App />))
  startTransition(async () => { setValue(1); await work.promise })
  await tick()
  flushSync(() => setOther(1))
  expect(container.textContent).toBe('0 1')
  work.resolve(); await tick(); await tick()
  expect(container.textContent).toBe('1 1')
  root.unmount()
})

it('still commits synchronous Action updates right away', async () => {
  let start!: (fn: () => void) => void, setValue!: (value: number) => void
  function App() {
    const [pending, transition] = useTransition(), [value, set] = useState(0)
    start = transition; setValue = set
    return <b>{`${pending} ${value}`}</b>
  }
  const container = document.createElement('div'), root = createRoot(container)
  flushSync(() => root.render(<App />))
  start(() => setValue(1))
  await tick()
  expect(container.textContent).toBe('false 1')
  root.unmount()
})
