import { expect, it, vi } from 'vitest'
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'

// renderToString can't wait for a suspended boundary, and nothing streams its
// content later. React marks the boundary for client rendering, so hydration
// renders the content and reports one recoverable error.
function data(value: string) {
  const promise = Promise.resolve(value) as Promise<string> & { status?: string; value?: string }
  promise.status = 'pending'
  promise.then(result => { promise.status = 'fulfilled'; promise.value = result })
  return promise
}

const cases = {
  lazy: () => {
    const Lazy = React.lazy(() => Promise.resolve({ default: () => <i>content</i> }))
    return () => <Lazy />
  },
  use: () => {
    const promise = data('content')
    return () => <i>{React.use(promise)}</i>
  },
}

for (const [name, make] of Object.entries(cases)) {
  it(`hydrates a boundary that suspended in renderToString (${name})`, async () => {
    const Child = make()
    const App = () => <div><React.Suspense fallback={<u>loading</u>}><Child /></React.Suspense><p>after</p></div>
    const container = document.createElement('div')
    document.body.appendChild(container)
    container.innerHTML = renderToString(<App />)
    expect(container.querySelector('u')?.textContent).toBe('loading')
    expect(container.querySelector('[id^="B:"]')).toBe(null)
    const after = container.querySelector('p')
    const errors: unknown[] = []
    const root = hydrateRoot(container, <App />, { onRecoverableError: error => errors.push(error) })
    try {
      await vi.waitFor(() => expect(container.querySelector('i')?.textContent).toBe('content'))
      expect(container.querySelectorAll('u')).toHaveLength(0)
      expect(container.querySelector('p')).toBe(after)
      expect(errors).toHaveLength(1)
    } finally {
      root.unmount()
      container.remove()
    }
  })
}

it('renderToStaticMarkup emits only the fallback of a suspended boundary', () => {
  const Child = cases.use()
  expect(renderToStaticMarkup(<div><React.Suspense fallback={<u>loading</u>}><Child /></React.Suspense></div>))
    .toBe('<div><u>loading</u></div>')
})

it('reports an incomplete server boundary once even when a sibling delays hydration', async () => {
  const Child = cases.use()
  let resolveSibling!: (value: string) => void
  const sibling = new Promise<string>(resolve => { resolveSibling = resolve })
  let attemptedSibling!: () => void
  const siblingAttempt = new Promise<void>(resolve => { attemptedSibling = resolve })
  function Sibling() {
    attemptedSibling()
    return <p>{React.use(sibling)}</p>
  }
  const App = ({ server = false }: { server?: boolean }) => (
    <div>
      <React.Suspense fallback={<u>loading</u>}><Child /></React.Suspense>
      {server ? <p>sibling</p> : <Sibling />}
    </div>
  )
  const container = document.body.appendChild(document.createElement('div'))
  container.innerHTML = renderToString(<App server />)
  const errors: unknown[] = []
  const root = hydrateRoot(container, <App />, { onRecoverableError: error => errors.push(error) })
  try {
    await siblingAttempt
    resolveSibling('sibling')
    await vi.waitFor(() => expect(container.textContent).toBe('contentsibling'))
    expect(errors).toHaveLength(1)
  } finally {
    root.unmount()
    container.remove()
  }
})
