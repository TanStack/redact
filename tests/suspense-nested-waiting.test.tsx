import { act, Suspense, use, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

type Load = (promise: Promise<void>) => void

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>(yes => { resolve = yes })
  return { promise, resolve }
}

/** The text a person sees. A waiting boundary keeps its content in the DOM with `display: none`. */
const shown = (node: Node): string =>
  node.nodeType === 3 ? node.nodeValue! : (node as HTMLElement).style.display === 'none' ? '' : [...node.childNodes].map(shown).join('')

/** An outer boundary with a part of its own, and an inner boundary with another part. */
async function mount() {
  const container = document.createElement('div'), root = createRoot(container)
  const load: Record<string, Load> = {}
  function Part({ name }: { name: string }) {
    const [promise, setPromise] = useState<Promise<void> | null>(null)
    load[name] = setPromise
    if (promise) use(promise)
    return <p>{name} </p>
  }
  await act(() => root.render(
    <Suspense fallback={<i>loading all</i>}>
      <Part name="outer" />
      <Suspense fallback={<i>loading inner</i>}>
        <Part name="inner" />
      </Suspense>
    </Suspense>
  ))
  expect(shown(container)).toBe('outer inner ')
  return { container, root, outer: load.outer!, inner: load.inner! }
}

it('hides the fallback of an inner boundary when the outer boundary starts to wait', async () => {
  const { container, root, outer, inner } = await mount()
  const outerData = deferred(), innerData = deferred()
  try {
    await act(() => inner(innerData.promise))
    expect(shown(container)).toBe('outer loading inner')
    await act(() => outer(outerData.promise))
    expect(shown(container)).toBe('loading all')
    await act(async () => outerData.resolve())
    expect(shown(container)).toBe('outer loading inner')
    await act(async () => innerData.resolve())
    expect(shown(container)).toBe('outer inner ')
  } finally { await act(() => root.unmount()) }
})

it('shows the content of an inner boundary that starts to wait while the outer boundary hides it', async () => {
  const { container, root, outer, inner } = await mount()
  const outerData = deferred(), innerData = deferred()
  try {
    await act(() => outer(outerData.promise))
    expect(shown(container)).toBe('loading all')
    await act(() => inner(innerData.promise))
    expect(shown(container)).toBe('loading all')
    await act(async () => outerData.resolve())
    expect(shown(container)).toBe('outer loading inner')
    await act(async () => innerData.resolve())
    expect(shown(container)).toBe('outer inner ')
  } finally { await act(() => root.unmount()) }
})
