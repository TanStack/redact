import { expect, it } from 'vitest'
import { createElement as h, Suspense } from 'react'
import { renderToReadableStream } from 'react-dom/server'

it('reveals content that resolves before its suspended fallback', async () => {
  let contentDone = false
  let releaseContent!: () => void
  const content = new Promise<void>(resolve => { releaseContent = () => { contentDone = true; resolve() } })
  const fallback = new Promise<void>(() => {})
  function Content() {
    if (!contentDone) throw content
    return h('b', null, 'content')
  }
  function Fallback(): null {
    throw fallback
  }
  const stream = await renderToReadableStream(h('main', null,
    h(Suspense, { fallback: h('u', null, 'outer') },
      h(Suspense, { fallback: h(Fallback) }, h(Content))),
  ))
  releaseContent()
  await stream.allReady
  const html = await new Response(stream).text()
  expect(html).toContain('<b>content</b>')
})

it('can render the root fallback after the content rejects', async () => {
  const error = new Error('content failed')
  let rejectContent!: () => void
  let releaseFallback!: () => void
  let didReject = false
  let fallbackReady = false
  const content = new Promise<void>((_, reject) => {
    rejectContent = () => {
      didReject = true
      reject(error)
    }
  })
  const fallback = new Promise<void>(resolve => {
    releaseFallback = () => {
      fallbackReady = true
      resolve()
    }
  })
  function Content(): null {
    throw didReject ? error : content
  }
  function Fallback() {
    if (!fallbackReady) throw fallback
    return h('b', null, 'fallback')
  }
  const errors: unknown[] = []
  const shell = renderToReadableStream(h(Suspense, { fallback: h(Fallback) }, h(Content)), {
    onError: value => { errors.push(value) },
  })
  rejectContent()
  await Promise.resolve()
  releaseFallback()
  expect(await new Response(await shell).text()).toContain('<b>fallback</b>')
  expect(errors).toEqual([error])
})
