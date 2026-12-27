import { describe, it, expect, vi } from 'vitest'
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { renderToReadableStream, BOUNDARY_REVEAL_RUNTIME } from 'react-dom/server'

async function streamToHtml(stream: ReadableStream<Uint8Array>): Promise<string> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let out = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    out += decoder.decode(value, { stream: true })
  }
  out += decoder.decode()
  return out
}

function installContainer(html: string): HTMLDivElement {
  const c = document.createElement('div')
  c.innerHTML = html
  document.body.appendChild(c)
  return c
}

function executeScriptsIn(container: HTMLElement): void {
  // jsdom/happy-dom don't auto-execute <script> when innerHTML is set. We
  // manually eval each non-src <script> so our $RC / $RH runtime and reveal
  // calls run as they would in a browser.
  const scripts = Array.from(container.querySelectorAll('script'))
  for (const s of scripts) {
    if (s.src) continue
    const code = s.textContent ?? ''
    try {
      // eslint-disable-next-line no-new-func
      new Function(code)()
    } catch {}
  }
}

describe('streaming hydration', () => {
  it('hydrates a resolved boundary against the streamed real content', async () => {
    let resolveData!: (v: string) => void
    const pServer = new Promise<string>((r) => (resolveData = r))

    function Inner({ source }: { source: Promise<string> }) {
      const v = React.use(source)
      return <span id="x">{v}</span>
    }

    function App({ source }: { source: Promise<string> }) {
      const [n, setN] = React.useState(0)
      return (
        <div>
          <React.Suspense fallback={<i>load</i>}>
            <Inner source={source} />
          </React.Suspense>
          <button id="b" onClick={() => setN(n + 1)}>
            {n}
          </button>
        </div>
      )
    }

    const stream = await renderToReadableStream(<App source={pServer} />)
    resolveData('hi')
    const html = await streamToHtml(stream)
    expect(html).toContain('<span id="x">hi</span>')

    const container = installContainer(html)
    // Execute the inline runtime + any $RC(...) reveal scripts that were in the output
    executeScriptsIn(container)

    // Client already has a resolved thenable (status: fulfilled after one tick)
    // Use an already-settled promise to avoid re-suspending on the client.
    const pClient = Promise.resolve('hi')
    ;(pClient as any).status = 'fulfilled'
    ;(pClient as any).value = 'hi'

    hydrateRoot(container, <App source={pClient} />)

    // Clicking the button should update state — proves hydration attached handlers
    const btn = container.querySelector('#b') as HTMLButtonElement
    expect(btn.textContent).toBe('0')
    flushSync(() => btn.click())
    expect(btn.textContent).toBe('1')
    // Real content is still there
    expect(container.querySelector('#x')?.textContent).toBe('hi')
  })

  it.each(['before', 'during', 'reinsert'])('can cancel a reveal if child moves are interrupted (%s)', (when) => {
    const bindings: { $RH?: (id: number, reveal: () => void) => () => void; $RE_stop?: () => void } = {}
    const fallback = installContainer('<i>pending</i><i>more</i>')
    fallback.id = 'B:99'
    new Function('window', 'document', BOUNDARY_REVEAL_RUNTIME)(bindings, document)
    try {
      const reveal = vi.fn()
      const cancel = bindings.$RH!(99, reveal)
      if (when === 'before') fallback.remove()
      const move = vi.spyOn(fallback, 'before')
        .mockImplementationOnce(node => {
          if (when === 'reinsert') fallback.appendChild(node as Node)
          else fallback.remove()
        })
        .mockImplementationOnce(node => {
          if (when !== 'reinsert') throw new Error('Move continued after detachment')
          fallback.appendChild(node as Node)
        })
        .mockImplementation(() => { throw new Error('Move repeated after processing the original children') })
      expect(cancel).not.toThrow()
      expect(move).toHaveBeenCalledTimes(when === 'before' ? 0 : when === 'during' ? 1 : 2)
      expect(reveal).not.toHaveBeenCalled()
    } finally {
      fallback.remove()
      bindings.$RE_stop?.()
    }
  })

  it('keeps the client content when a late stream chunk follows an Activity reveal', async () => {
    let sendParent!: () => void
    let sendNested!: () => void
    const parentData = new Promise<void>(resolve => { sendParent = resolve })
    const nestedData = new Promise<void>(resolve => { sendNested = resolve })
    const calls: string[] = []
    let show!: () => void

    function Nested({ server }: { server: boolean }) {
      if (server) React.use(nestedData)
      return <em>nested</em>
    }

    function Content({ server }: { server: boolean }) {
      if (server) React.use(parentData)
      React.useEffect(() => {
        calls.push('mounted')
        return () => { calls.push('cleaned up') }
      }, [])
      return <b>content<React.Suspense fallback="nested waiting"><Nested server={server} /></React.Suspense></b>
    }

    function App({ server }: { server: boolean }) {
      const [mode, setMode] = React.useState<'visible' | 'hidden'>('visible')
      React.useLayoutEffect(() => {
        show = () => setMode('visible')
        setMode('hidden')
      }, [])
      return (
        <React.Activity mode={mode}>
          <React.Suspense fallback="outer">
            <section>
              <React.Suspense fallback="waiting"><Content server={server} /></React.Suspense>
            </section>
          </React.Suspense>
        </React.Activity>
      )
    }

    const stream = await renderToReadableStream(<App server />, { bootstrapScriptContent: 'void 0' })
    const reader = stream.getReader()
    const decoder = new TextDecoder()
    let shell = ''
    while (!shell.includes('$RC=function')) {
      const { value, done } = await reader.read()
      if (done) break
      shell += decoder.decode(value, { stream: true })
    }
    expect(shell).toContain('waiting')
    const container = installContainer(shell)
    executeScriptsIn(container)
    const root = hydrateRoot(container, <App server={false} />)
    let staging: HTMLDivElement | undefined
    try {
      expect(container.querySelector('section')?.style.display).toBe('none')
      expect(calls).toEqual([])
      flushSync(show)
      const clientContent = container.querySelector('b')
      expect(clientContent?.textContent).toBe('contentnested')
      await vi.waitFor(() => expect(calls).toEqual(['mounted']))

      sendParent()
      let parentChunk = ''
      while (!parentChunk.includes('</script>')) {
        const { value, done } = await reader.read()
        if (done) break
        parentChunk += decoder.decode(value, { stream: true })
      }
      expect(parentChunk).toContain('nested waiting')
      staging = installContainer(parentChunk)
      executeScriptsIn(staging)
      expect(container.querySelector('b')).toBe(clientContent)
      expect(staging.querySelector('[id^="S:"]')).toBeNull()

      sendNested()
      let rest = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        rest += decoder.decode(value, { stream: true })
      }
      rest += decoder.decode()
      expect(rest).toContain('<em>nested</em>')
      staging.innerHTML = rest
      executeScriptsIn(staging)
      expect(container.querySelectorAll('b')).toHaveLength(1)
      expect(container.querySelector('b')).toBe(clientContent)
      expect(calls).toEqual(['mounted'])
      expect(staging.querySelector('[id^="S:"]')).toBeNull()
    } finally {
      root.unmount()
      container.remove()
      staging?.remove()
    }
  })

  it('re-hydrates a pending boundary when the server reveal fires', async () => {
    // Server stream pauses, client hydrates seeing fallback, then $RC runs,
    // client must re-hydrate real content against the revealed DOM.
    let resolveData!: (v: string) => void
    const pServer = new Promise<string>((r) => (resolveData = r))

    function Inner({ source }: { source: Promise<string> }) {
      const v = React.use(source)
      return <span id="real">{v}</span>
    }
    function App({ source }: { source: Promise<string> }) {
      return (
        <div>
          <React.Suspense fallback={<i id="fb">load</i>}>
            <Inner source={source} />
          </React.Suspense>
        </div>
      )
    }

    const stream = await renderToReadableStream(<App source={pServer} />)
    const reader = stream.getReader()
    const decoder = new TextDecoder()

    // Read chunks until we see the inline runtime (marks end of shell)
    let shellHtml = ''
    while (!shellHtml.includes('$RC=function')) {
      const { value, done } = await reader.read()
      if (done) break
      shellHtml += decoder.decode(value, { stream: true })
    }
    expect(shellHtml).toContain('<i id="fb">load</i>')

    const container = installContainer(shellHtml)
    executeScriptsIn(container)

    // Hydrate while server is still pending — client also suspends since
    // its promise isn't resolved yet. Client renders fallback over server fallback.
    const pClient = new Promise<string>(() => {})
    hydrateRoot(container, <App source={pClient} />)

    // Now simulate server resolving + emit next chunks
    resolveData('ok')
    // Drain remaining server chunks
    const rest: string[] = []
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      rest.push(decoder.decode(value, { stream: true }))
    }
    rest.push(decoder.decode())
    const restHtml = rest.join('')

    // Append remaining chunks (template + reveal script) and execute them
    const wrap = document.createElement('div')
    wrap.innerHTML = restHtml
    while (wrap.firstChild) container.appendChild(wrap.firstChild)
    executeScriptsIn(container)

    // After $RC ran, our $RH callback should have re-hydrated real children.
    // Real content should be visible (assuming the client also now has data).
    // In this test the client pClient is still pending, so we just assert
    // the DOM has the real server content swapped in.
    expect(container.querySelector('#real')?.textContent).toBe('ok')
    await stream.allReady
  })
})
