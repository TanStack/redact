import { act, startTransition, Suspense, use, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

type Setters = { name: (name: string) => void, load: (promise: Promise<void>) => void }

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>(yes => { resolve = yes })
  return { promise, resolve }
}

/** Two boundaries side by side, each with a title and a panel that waits for the promise it gets. */
async function mount() {
  const container = document.createElement('div'), root = createRoot(container)
  const left = {} as Setters, right = {} as Setters
  function Title({ set }: { set: Setters }) {
    const [name, setName] = useState('old')
    set.name = setName
    return <b>{name} </b>
  }
  function Panel({ set }: { set: Setters }) {
    const [promise, setPromise] = useState<Promise<void> | null>(null)
    set.load = setPromise
    if (promise) use(promise)
    return <span>{promise ? 'open ' : 'closed '}</span>
  }
  await act(() => root.render(
    <>
      <Suspense fallback={<i>left waits </i>}><Title set={left} /><Panel set={left} /></Suspense>
      <Suspense fallback={<i>right waits </i>}><Title set={right} /><Panel set={right} /></Suspense>
    </>
  ))
  expect(container.textContent).toBe('old closed old closed ')
  return { container, root, left, right }
}

it('applies a transition update of a component that a waiting boundary hides', async () => {
  const { container, root, left } = await mount()
  const data = deferred()
  try {
    await act(() => left.load(data.promise))
    await act(() => startTransition(() => left.name('new')))
    await act(async () => data.resolve())
    expect(container.textContent).toBe('new open old closed ')
  } finally { await act(() => root.unmount()) }
})

it('applies a hidden update of a transition that another component holds, without an update loop', async () => {
  const { container, root, left, right } = await mount()
  const leftData = deferred(), rightData = deferred()
  try {
    await act(() => left.load(leftData.promise))
    await act(() => startTransition(() => {
      left.name('new')
      right.load(rightData.promise)
    }))
    // The transition is held, so the right boundary keeps its committed content.
    expect(container.textContent).toContain('left waits old closed ')
    await act(async () => { leftData.resolve(); rightData.resolve() })
    expect(container.textContent).toBe('new open old open ')
  } finally { await act(() => root.unmount()) }
})
