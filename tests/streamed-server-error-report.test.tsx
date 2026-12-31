import { act, Suspense, use } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

// Server markup below is copied from React 19.3.1 renderToPipeableStream output
// (development build, then production build), with file paths shortened.
const message = 'Switched to client rendering because the server rendering errored:\n\nboom'
const serverStack = message.replace('boom', 'Error: boom\n    at Boom (app.js:8:102)')
const componentStack = '\n    at Boom (app.js:8:102)\n    at Suspense (<anonymous>)\n    at section (<anonymous>)'
const attr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const developmentMarkup = `<!--$!--><template data-dgst="digest-A" data-msg="${attr(message)}" data-stck="${attr(serverStack)}" data-cstck="${attr(componentStack)}"></template><i>loading A</i><!--/$-->`
const productionMarkup = '<!--$!--><template></template><i>loading B</i><!--/$-->'
const clientOnlyMarkup = '<!--$!--><template data-dgst=""></template><i>loading C</i><!--/$-->'

function deferred() {
  let resolve!: (text: string) => void
  const promise = new Promise<string>(done => { resolve = done })
  return { promise, resolve }
}

it('reports React server Suspense errors like React before the boundaries resolve', async () => {
  const container = document.createElement('div')
  container.innerHTML = `<section>${developmentMarkup}${productionMarkup}${clientOnlyMarkup}</section>`
  const a = deferred()
  const b = deferred()
  const c = deferred()
  const errors: [Error & { digest?: string }, string | null | undefined][] = []
  function Content({ data }: { data: Promise<string> }) {
    return <b>{use(data)}</b>
  }
  const root = hydrateRoot(container, <section>
    <Suspense fallback={<i>loading A</i>}><Content data={a.promise} /></Suspense>
    <Suspense fallback={<i>loading B</i>}><Content data={b.promise} /></Suspense>
    <Suspense fallback={<i>loading C</i>}><Content data={c.promise} /></Suspense>
  </section>, {
    onRecoverableError: (error, info) => {
      if (error instanceof Error) errors.push([error, info.componentStack])
    },
  })
  try {
    await vi.waitFor(() => expect(errors).toHaveLength(2))
    expect(errors.map(([error, stack]) => [error.message, error.stack, error.digest, stack])).toEqual([
      [message, serverStack, 'digest-A', componentStack],
      ['The server could not finish this Suspense boundary, likely due to an error during server rendering. Switched to client rendering.', '', undefined, null],
    ])
    expect(container.textContent).toBe('loading Aloading Bloading C')
    await act(() => b.resolve('done B'))
    await vi.waitFor(() => expect(container.textContent).toBe('loading Adone Bloading C'))
    await act(() => a.resolve('done A'))
    await act(() => c.resolve('done C'))
    await vi.waitFor(() => expect(container.textContent).toBe('done Adone Bdone C'))
    expect(errors).toHaveLength(2)
  } finally {
    await act(() => root.unmount())
  }
})

it.each([
  'NEXT_HTTP_ERROR_FALLBACK;404',
  'NEXT_REDIRECT;;%2Fdestination',
  'NEXT_REDIRECT;;',
  'NEXT_REDIRECT;replace;;307;',
  'NEXT_REDIRECT;replace;/destination?query=a;b;307;',
  'NEXT_REDIRECT;replace;/destination?query=a;\nb;307;',
])('does not report framework navigation signal %s', async digest => {
  const { hydrateRoot: hydrateFrameworkRoot } = await import('../packages/redact/src/next/client')
  const container = document.createElement('div')
  const notFound = developmentMarkup.replace('digest-A', digest)
  container.innerHTML = `<section>${notFound}${developmentMarkup}</section>`
  const onRecoverableError = vi.fn()
  const root = hydrateFrameworkRoot(container, <section>
    <Suspense fallback={<i>not found</i>}><b>missing route</b></Suspense>
    <Suspense fallback={<i>loading A</i>}><b>recovered</b></Suspense>
  </section>, { onRecoverableError })
  try {
    await vi.waitFor(() => expect(container.textContent).toBe('missing routerecovered'))
    expect(onRecoverableError).toHaveBeenCalledTimes(1)
    expect(onRecoverableError).toHaveBeenCalledWith(expect.objectContaining({ digest: 'digest-A' }), expect.any(Object))
  } finally {
    await act(() => root.unmount())
  }
})
