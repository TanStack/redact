import { act, startTransition, Suspense, use, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

const settle = async () => { for (let i = 0; i < 10; i++) await new Promise(yes => setTimeout(yes, 0)) }

// React 19 retries a failed render once with the root's other pending updates,
// including a transition, before it reports the error.
async function mount(fails: (count: number, page: string) => boolean) {
  let resolve!: (value: string) => void
  const promise = new Promise<string>(yes => { resolve = yes })
  const set = {} as { page: (page: string) => void, count: (count: number) => void }
  function Page({ name }: { name: string }) {
    return <span>{name === 'B' ? use(promise) : name}</span>
  }
  function Count({ count, page }: { count: number, page: string }) {
    if (fails(count, page)) throw new Error('needs the next page')
    return <b>{count}</b>
  }
  function App() {
    const [page, setPage] = useState('A'), [count, setCount] = useState(0)
    set.page = setPage
    set.count = setCount
    return <><Count count={count} page={page} /><Suspense fallback={<i>Loading</i>}><Page name={page} /></Suspense></>
  }
  const container = document.createElement('div'), errors: string[] = []
  const root = createRoot(container, { onUncaughtError: error => errors.push((error as Error).message) })
  await act(() => root.render(<App />))
  const visible = () => [...container.querySelectorAll('b, span, i')]
    .filter(node => (node as HTMLElement).style.display !== 'none')
    .map(node => node.textContent).join('')
  return { container, root, set, errors, resolve, visible }
}

it('retries an urgent update that fails without its pending transition', async () => {
  const { root, set, errors, resolve, visible } = await mount((count, page) => count === 1 && page === 'A')
  try {
    startTransition(() => set.page('B'))
    set.count(1)
    await settle()
    expect(errors).toEqual([])
    expect(visible()).toBe('1Loading')
    resolve('B')
    await vi.waitFor(() => expect(visible()).toBe('1B'))
    expect(errors).toEqual([])
  } finally { await act(() => root.unmount()) }
})

it('still reports an error that the pending transition does not fix', async () => {
  const { container, root, set, errors } = await mount(count => count === 1)
  try {
    startTransition(() => set.page('B'))
    set.count(1)
    await settle()
    expect(errors).toEqual(['needs the next page'])
    expect(container.textContent).toBe('')
  } finally { await act(() => root.unmount()) }
})
