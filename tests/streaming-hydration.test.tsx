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

async function readStreamUntil(reader: ReadableStreamDefaultReader<Uint8Array>, decoder: TextDecoder, marker: string | null): Promise<string> {
  let out = ''
  for (;;) {
    if (marker && out.includes(marker)) break
    const { value, done } = await reader.read()
    if (done) return out + decoder.decode()
    out += decoder.decode(value, { stream: true })
  }
  return out
}

describe('streaming hydration', () => {
  it.each([false, true])('retires server markers after fallback recovery, waiting on client: %s', async wait => {
    let finishClient!: () => void
    const ready = new Promise<void>(resolve => { finishClient = resolve })
    function Content({ server }: { server: boolean }) {
      if (server) throw new Error('fixture server failure')
      if (wait) React.use(ready)
      return <strong>client</strong>
    }
    const app = (server: boolean) => (
      <section><b>before</b><React.Suspense fallback={<i>waiting</i>}><Content server={server} /></React.Suspense><b>after</b></section>
    )
    const stream = await renderToReadableStream(app(true), { onError() {} })
    const container = installContainer(await streamToHtml(stream))
    const report = vi.fn()
    const root = hydrateRoot(container, app(false), { onRecoverableError: report })
    const section = container.querySelector('section')!
    try {
      expect(section.textContent).toBe(wait ? 'beforewaitingafter' : 'beforeclientafter')
      expect([...section.childNodes].filter(node => node.nodeType === Node.COMMENT_NODE)).toEqual([])
      expect(report).toHaveBeenCalledOnce()
      finishClient()
      await vi.waitFor(() => expect(section.textContent).toBe('beforeclientafter'))
      expect([...section.childNodes].filter(node => node.nodeType === Node.COMMENT_NODE)).toEqual([])
    } finally {
      finishClient()
      root.unmount()
      container.remove()
    }
  })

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

  it.each(['before', 'during', 'reinsert'])('stops moving server nodes when a reveal is interrupted (%s)', (when) => {
    const bindings: { $RC?: (id: number) => void; $RE_stop?: () => void } = {}
    const fallback = installContainer('<i>pending</i>')
    fallback.id = 'B:99'
    const staging = installContainer('')
    staging.id = 'S:99'
    const elementName = `redact-interrupt-stream-${when}`
    const parent = staging.parentNode
    const moved = vi.fn()
    customElements.define(elementName, class extends HTMLElement {
      connectedCallback() {
        if (this.parentNode !== parent) return
        moved()
        if (when === 'during') fallback.remove()
        if (when === 'reinsert' && moved.mock.calls.length <= 2) staging.appendChild(this)
      }
    })
    staging.append(document.createElement(elementName), document.createElement(elementName))
    new Function('window', 'document', BOUNDARY_REVEAL_RUNTIME)(bindings, document)
    try {
      if (when === 'before') fallback.remove()
      expect(() => bindings.$RC!(99)).not.toThrow()
      expect(moved).toHaveBeenCalledTimes(when === 'before' ? 0 : when === 'during' ? 1 : 2)
      expect(staging.isConnected).toBe(false)
    } finally {
      fallback.remove()
      staging.remove()
      bindings.$RE_stop?.()
    }
  })

  it('discards streamed nodes when their custom element synchronously commits client content', async () => {
    let resolveReady!: () => void
    const ready = new Promise<void>(resolve => { resolveReady = resolve })
    function ServerContent() {
      React.use(ready)
      return React.createElement('redact-reveal-on-connect', null, 'server')
    }
    const app = (server: boolean) => (
      <section>
        <React.Suspense fallback="waiting">
          {server ? <ServerContent /> : <b>client</b>}
        </React.Suspense>
      </section>
    )
    const reader = (await renderToReadableStream(app(true), { bootstrapScriptContent: 'void 0' })).getReader()
    const decoder = new TextDecoder()
    const container = installContainer(await readStreamUntil(reader, decoder, '$RC=function'))
    executeScriptsIn(container)
    const root = hydrateRoot(container, app(false))
    const section = container.querySelector('section')
    const connected = vi.fn()
    customElements.define('redact-reveal-on-connect', class extends HTMLElement {
      connectedCallback() {
        if (this.parentNode === section) {
          connected()
          flushSync(() => root.render(app(false)))
        }
      }
    })
    let staging: HTMLDivElement | undefined
    try {
      expect(section?.textContent).toBe('waiting')
      resolveReady()
      staging = installContainer(await readStreamUntil(reader, decoder, null))
      executeScriptsIn(staging)
      expect(connected).toHaveBeenCalledOnce()
      expect(section?.textContent).toBe('client')
      expect(section?.querySelector('redact-reveal-on-connect')).toBeNull()
      expect(staging.querySelector('[id^="S:"]')).toBeNull()
    } finally {
      resolveReady()
      root.unmount()
      container.remove()
      staging?.remove()
    }
  })

  it('retires the pending server fallback when the client unmounts its Suspense boundary', async () => {
    let resolveServer!: () => void
    const ready = new Promise<void>(resolve => { resolveServer = resolve })
    function ServerContent() {
      React.use(ready)
      return <strong>server</strong>
    }
    const initial = <section><React.Suspense fallback="waiting"><ServerContent /></React.Suspense></section>
    const reader = (await renderToReadableStream(initial, { bootstrapScriptContent: 'void 0' })).getReader()
    const decoder = new TextDecoder()
    const container = installContainer(await readStreamUntil(reader, decoder, '$RC=function'))
    executeScriptsIn(container)
    const root = hydrateRoot(container, initial)
    const section = container.querySelector('section')
    let staging: HTMLDivElement | undefined
    try {
      expect(section?.textContent).toBe('waiting')
      flushSync(() => root.render(<section><b>client</b></section>))
      expect(container.querySelector('section')).toBe(section)
      expect(section?.innerHTML).toBe('<b>client</b>')
      resolveServer()
      staging = installContainer(await readStreamUntil(reader, decoder, null))
      executeScriptsIn(staging)
      expect(section?.innerHTML).toBe('<b>client</b>')
      expect(staging.querySelector('[id^="S:"]')).toBeNull()
    } finally {
      resolveServer()
      root.unmount()
      container.remove()
      staging?.remove()
    }
  })

  it('does not mount primary effects when a revealing custom element removes the host ancestor', async () => {
    let resolveServer!: () => void
    const ready = new Promise<void>(resolve => { resolveServer = resolve })
    const mounted = vi.fn()
    const connects = vi.fn()
    function ServerContent() {
      React.use(ready)
      React.useLayoutEffect(() => { mounted() }, [])
      return <>{React.createElement('redact-remove-host-on-reveal')}<strong>server</strong></>
    }
    const initial = <section><React.Suspense fallback="waiting"><ServerContent /></React.Suspense></section>
    const reader = (await renderToReadableStream(initial, { bootstrapScriptContent: 'void 0' })).getReader()
    const decoder = new TextDecoder()
    const container = installContainer(await readStreamUntil(reader, decoder, '$RC=function'))
    executeScriptsIn(container)
    const root = hydrateRoot(container, initial)
    const section = container.querySelector('section')!
    customElements.define('redact-remove-host-on-reveal', class extends HTMLElement {
      connectedCallback() {
        if (this.parentNode === section) {
          connects()
          flushSync(() => root.render(<article>replacement</article>))
        }
      }
    })
    let staging: HTMLDivElement | undefined
    try {
      expect(section.textContent).toBe('waiting')
      resolveServer()
      staging = installContainer(await readStreamUntil(reader, decoder, null))
      executeScriptsIn(staging)
      expect(connects).toHaveBeenCalledOnce()
      expect(container.querySelector('article')?.textContent).toBe('replacement')
      expect(mounted).not.toHaveBeenCalled()
    } finally {
      resolveServer()
      root.unmount()
      container.remove()
      staging?.remove()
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

  it('keeps primary content after cancelling a server fallback with the same host type', async () => {
    let sendServer!: () => void
    const serverData = new Promise<void>(resolve => { sendServer = resolve })
    let show!: () => void
    function App({ server }: { server: boolean }) {
      const [mode, setMode] = React.useState<'visible' | 'hidden'>('visible')
      React.useLayoutEffect(() => {
        show = () => setMode('visible')
        setMode('hidden')
      }, [])
      return (
        <React.Activity mode={mode}>
          <section>
            <React.Suspense fallback={<strong>waiting</strong>}>
              {server ? <ServerBody /> : <strong>content</strong>}
            </React.Suspense>
          </section>
        </React.Activity>
      )
    }
    function ServerBody() {
      React.use(serverData)
      return <strong>content</strong>
    }

    const stream = await renderToReadableStream(<App server />, { bootstrapScriptContent: 'void 0' })
    const reader = stream.getReader()
    const decoder = new TextDecoder()
    const container = installContainer(await readStreamUntil(reader, decoder, '$RC=function'))
    expect(container.querySelector('strong')?.textContent).toBe('waiting')
    executeScriptsIn(container)
    const root = hydrateRoot(container, <App server={false} />)
    let staging: HTMLDivElement | undefined
    try {
      flushSync(show)
      const content = container.querySelector('strong')
      expect(content?.textContent).toBe('content')
      expect(content?.closest('[id^="B:"]')).toBeNull()
      sendServer()
      staging = installContainer(await readStreamUntil(reader, decoder, null))
      executeScriptsIn(staging)
      expect(container.querySelectorAll('strong')).toHaveLength(1)
      expect(container.querySelector('strong')).toBe(content)
    } finally {
      sendServer()
      staging?.remove()
      root.unmount()
      container.remove()
    }
  })

  it('activates streamed inline styles without restoring retired server content', async () => {
    let finish!: () => void
    const pending = new Promise<void>(resolve => { finish = resolve })
    function Content() {
      React.use(pending)
      return <><style href="late-test" precedence="p">{'.a{color:red}'}</style><b>server</b></>
    }
    const stream = await renderToReadableStream(<React.Suspense fallback="pending"><Content /></React.Suspense>, {
      bootstrapScriptContent: 'void 0',
    })
    const reader = stream.getReader()
    const decoder = new TextDecoder()
    const container = installContainer(await readStreamUntil(reader, decoder, 'id="B:0"'))
    const bindings: {
      $RH?: (id: number, onReveal: () => void) => (retire?: boolean) => void
      $RC?: (id: number, inline?: boolean) => void
      $RE_stop?: () => void
    } = {}
    new Function('window', 'document', BOUNDARY_REVEAL_RUNTIME)(bindings, document)
    let staging: HTMLDivElement | undefined
    try {
      const onReveal = vi.fn()
      bindings.$RH!(0, onReveal)(true)
      expect(container.querySelector('[id^="B:"]')).toBeNull()
      finish()
      staging = installContainer(await readStreamUntil(reader, decoder, null))
      const style = staging.querySelector('style[data-href="late-test"]')!
      expect(style.getAttribute('media')).toBe('not all')
      const reveal = Array.from(staging.querySelectorAll('script')).find(script => script.textContent?.startsWith('$RC('))
      new Function('$RC', reveal!.textContent!)(bindings.$RC)
      expect(onReveal).not.toHaveBeenCalled()
      expect(style.getAttribute('media')).toBeNull()
      expect(style.parentNode).toBe(document.head)
      expect(staging.querySelector('[id^="S:"]')).toBeNull()
      expect(container.textContent).not.toContain('server')
    } finally {
      finish()
      container.remove()
      staging?.remove()
      bindings.$RE_stop?.()
      document.querySelectorAll('style[data-href="late-test"]').forEach(node => node.remove())
    }
  })

  it('discards style-free orphan chunks without scanning the document for styles', () => {
    const staging = installContainer('<div hidden id="S:99"><b>orphan</b></div>')
    const bindings: { $RC?: (id: number) => void; $RE_stop?: () => void } = {}
    new Function('window', 'document', BOUNDARY_REVEAL_RUNTIME)(bindings, document)
    const scan = vi.spyOn(document, 'querySelectorAll')
    try {
      bindings.$RC!(99)
      expect(scan).not.toHaveBeenCalled()
      expect(staging.childElementCount).toBe(0)
    } finally {
      scan.mockRestore()
      bindings.$RE_stop?.()
      staging.remove()
    }
  })

  it('retires a pending boundary inside the fallback the client discarded', async () => {
    let sendParent!: () => void
    let sendNested!: () => void
    const parentData = new Promise<void>(r => { sendParent = r })
    const nestedData = new Promise<void>(r => { sendNested = r })
    let show!: () => void
    function Slow({ server }: { server: boolean }) {
      if (server) React.use(nestedData)
      return <em>slow</em>
    }
    function Content({ server }: { server: boolean }) {
      if (server) React.use(parentData)
      return <b>content</b>
    }
    function App({ server }: { server: boolean }) {
      const [mode, setMode] = React.useState<'visible' | 'hidden'>('visible')
      React.useLayoutEffect(() => { show = () => setMode('visible'); setMode('hidden') }, [])
      return (
        <React.Activity mode={mode}>
          <section>
            <React.Suspense fallback={<React.Suspense fallback="nested waiting"><Slow server={server} /></React.Suspense>}>
              <Content server={server} />
            </React.Suspense>
          </section>
        </React.Activity>
      )
    }
    const stream = await renderToReadableStream(<App server />, { bootstrapScriptContent: 'void 0' })
    const reader = stream.getReader()
    const decoder = new TextDecoder()
    const shell = await readStreamUntil(reader, decoder, '$RC=function')
    const container = installContainer(shell)
    executeScriptsIn(container)
    const root = hydrateRoot(container, <App server={false} />)
    let staging: HTMLDivElement | undefined
    try {
      flushSync(show)
      await new Promise(r => setTimeout(r, 0))
      expect(container.querySelector('b')?.textContent).toBe('content')
      sendParent()
      const parentChunk = await readStreamUntil(reader, decoder, '</script>')
      staging = installContainer(parentChunk)
      executeScriptsIn(staging)
      sendNested()
      const rest = await readStreamUntil(reader, decoder, null)
      staging.innerHTML = rest
      executeScriptsIn(staging)
      expect(container.querySelector('em')).toBeNull()
      expect(container.querySelectorAll('[id^="B:"]')).toHaveLength(0)
    } finally {
      root.unmount(); container.remove(); staging?.remove()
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
