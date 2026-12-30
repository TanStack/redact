import { expect, it } from 'vitest'
import { act, Activity, Suspense, use } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

it.each(['original', 'updated'])('hides a bare text node while its boundary suspends, then restores %s text', async restored => {
  let resolve!: () => void
  const pending = new Promise<void>(done => { resolve = done })
  function Text({ value, blocked }: { value: string, blocked?: boolean }) {
    if (blocked) use(pending)
    return value
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  const view = (value: string, blocked = false) =>
    <Suspense fallback={<i>Loading</i>}><Text value={value} blocked={blocked} /></Suspense>
  try {
    await act(() => { flushSync(() => root.render(view('original'))) })
    const node = container.firstChild
    expect(node?.nodeType).toBe(Node.TEXT_NODE)
    const text = node as Text & { style: { display: string } }
    text.style = { display: 'preserved' }
    await act(() => { flushSync(() => root.render(view(restored, true))) })
    expect(container.textContent).toBe('Loading')
    expect(node?.parentNode).toBe(container)
    await act(async () => { resolve(); await pending })
    expect(container.textContent).toBe(restored)
    expect(container.firstChild).toBe(node)
    expect(text.style.display).toBe('preserved')
  } finally {
    await act(() => root.unmount())
  }
})

it('hides and restores a bare text node across repeated suspensions', async () => {
  let resolve!: () => void
  let pending = new Promise<void>(done => { resolve = done })
  function Text({ value, blocked }: { value: string, blocked?: boolean }) {
    if (blocked) use(pending)
    return value
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  const view = (value: string, blocked = false) =>
    <Suspense fallback={<i>Loading</i>}><Text value={value} blocked={blocked} /></Suspense>
  try {
    await act(() => { flushSync(() => root.render(view('first'))) })
    const node = container.firstChild
    await act(() => { flushSync(() => root.render(view('second', true))) })
    expect(container.textContent).toBe('Loading')
    await act(async () => { resolve(); await pending })
    expect(container.textContent).toBe('second')
    pending = new Promise<void>(done => { resolve = done })
    await act(() => { flushSync(() => root.render(view('third', true))) })
    expect(container.textContent).toBe('Loading')
    expect(node?.parentNode).toBe(container)
    await act(async () => { resolve(); await pending })
    expect(container.textContent).toBe('third')
    expect(container.firstChild).toBe(node)
  } finally {
    await act(() => root.unmount())
  }
})

it.each(['before', 'after'] as const)('keeps portal text hidden when ancestor Activity reveals %s Suspense resolves', async timing => {
  const container = document.body.appendChild(document.createElement('div'))
  const target = document.body.appendChild(document.createElement('section'))
  const root = createRoot(container)
  let resolve!: () => void
  const promise = new Promise<void>(r => (resolve = r))
  let suspended = false
  function Child({ attempt }: { attempt: number }) {
    if (suspended && attempt) throw promise
    return <span>ready</span>
  }
  async function render(mode: 'hidden' | 'visible', attempt = 0) {
    await act(async () => root.render(
      <Activity mode={mode}>
        <Suspense fallback={<i>fallback</i>}>
          <Child attempt={attempt} />
          {createPortal('portal', target)}
        </Suspense>
      </Activity>,
    ))
  }
  try {
    await render('visible')
    expect(target.textContent).toBe('portal')
    await render('hidden')
    expect(target.textContent).toBe('')
    suspended = true
    await render('hidden', 1)
    expect(target.textContent).toBe('')
    if (timing === 'before') {
      await render('visible', 1)
      expect(container.querySelector('i')?.textContent).toBe('fallback')
      expect(target.textContent).toBe('')
    }
    suspended = false
    await act(async () => { resolve(); await promise })
    if (timing === 'after') {
      expect(target.textContent).toBe('')
      await render('visible', 1)
    }
    expect(container.querySelector('i')).toBeNull()
    expect(target.textContent).toBe('portal')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    target.remove()
  }
})

it('restores bare text after Activity hides and reveals even when the DOM node has a style expando', async () => {
  const host = document.createElement('div')
  const root = createRoot(host)
  const view = (mode: 'hidden' | 'visible') =>
    <Activity mode={mode}>{'kept'}</Activity>
  try {
    await act(() => { flushSync(() => root.render(view('visible'))) })
    const node = host.firstChild as Text & { style: { display: string } }
    node.style = { display: 'preserved' }
    await act(() => { flushSync(() => root.render(view('hidden'))) })
    expect(host.textContent).toBe('')
    await act(() => { flushSync(() => root.render(view('visible'))) })
    expect(host.textContent).toBe('kept')
    expect(node.style.display).toBe('preserved')
  } finally {
    await act(() => root.unmount())
  }
})
