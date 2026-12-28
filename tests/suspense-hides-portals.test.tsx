import { describe, it, expect } from 'vitest'
import * as React from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

// React 19.3.1 hides the top-level nodes of the nearest portals inside a
// boundary that shows its fallback again, and restores them afterwards.
describe('Suspense hides portal content while showing a fallback', () => {
  it('hides and restores portal children when shown content suspends', async () => {
    const target = document.createElement('section')
    document.body.appendChild(target)
    let resolve!: () => void
    const promise = new Promise<void>((r) => (resolve = r))
    let suspend = false
    function Child() {
      if (suspend) throw promise
      return <span>ok</span>
    }
    function App({ s }: { s: boolean }) {
      return (
        <React.Suspense fallback={<i>fallback</i>}>
          {s ? <Child /> : <span>ok</span>}
          {createPortal(
            <>
              <b style={{ display: 'inline' }}>portal</b>
              <u>more</u>
            </>,
            target,
          )}
        </React.Suspense>
      )
    }
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => root.render(<App s={false} />))
    const bold = target.querySelector('b')!
    const under = target.querySelector('u')!
    suspend = true
    await act(async () => root.render(<App s />))
    expect(container.textContent).toContain('fallback')
    expect(target.querySelector('b')).toBe(bold)
    expect(bold.style.display).toBe('none')
    expect(under.style.display).toBe('none')
    suspend = false
    await act(async () => resolve())
    expect(container.textContent).not.toContain('fallback')
    expect(target.querySelector('b')).toBe(bold)
    expect(bold.style.display).toBe('inline')
    expect(under.style.display).toBe('')
    await act(async () => root.unmount())
  })

  it('hides portals nested inside a host element', async () => {
    const target = document.createElement('section')
    document.body.appendChild(target)
    let resolve!: () => void
    const promise = new Promise<void>((r) => (resolve = r))
    let suspend = false
    function Child() {
      if (suspend) throw promise
      return <span>ok</span>
    }
    function App({ s }: { s: boolean }) {
      return (
        <React.Suspense fallback={<i>fallback</i>}>
          {s ? <Child /> : <span>ok</span>}
          <div>{createPortal(<b>modal</b>, target)}</div>
        </React.Suspense>
      )
    }
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => root.render(<App s={false} />))
    const bold = target.querySelector('b')!
    suspend = true
    await act(async () => root.render(<App s />))
    expect(bold.style.display).toBe('none')
    suspend = false
    await act(async () => resolve())
    expect(target.querySelector('b')).toBe(bold)
    expect(bold.style.display).toBe('')
    await act(async () => root.unmount())
  })
  for (const inPortal of [true, false]) {
    it(`keeps a hidden Activity's display when it is revealed during a retry${inPortal ? ' in a portal' : ''}`, async () => {
      const Activity: any = (React as any).Activity
      const target = document.createElement('section')
      document.body.appendChild(target)
      let resolve!: () => void
      const promise = new Promise<void>((r) => (resolve = r))
      let suspend = false
      function Child() {
        if (suspend) throw promise
        return <span>ok</span>
      }
      function App({ s, mode }: { s: boolean; mode: string }) {
        const inner = (
          <Activity mode={mode}>
            <b style={{ display: 'inline' }}>x</b>
          </Activity>
        )
        return (
          <React.Suspense fallback={<i>fallback</i>}>
            {s ? <Child /> : <span>ok</span>}
            {inPortal ? <div>{createPortal(inner, target)}</div> : inner}
          </React.Suspense>
        )
      }
      const container = document.createElement('div')
      document.body.appendChild(container)
      const root = createRoot(container)
      await act(async () => root.render(<App s={false} mode="hidden" />))
      const bold = (inPortal ? target : container).querySelector('b')!
      expect(bold.style.display).toBe('none')
      suspend = true
      await act(async () => root.render(<App s mode="hidden" />))
      await act(async () => root.render(<App s mode="visible" />))
      expect(bold.style.display).toBe('none')
      suspend = false
      await act(async () => resolve())
      expect(container.textContent).not.toContain('fallback')
      expect(bold.style.display).toBe('inline')
      await act(async () => root.unmount())
    })
  }
})

it.each(['before', 'after'] as const)(
  'restores portal display when an ancestor Activity reveals %s Suspense resolves',
  async (timing) => {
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
        <React.Activity mode={mode}>
          <React.Suspense fallback={<i>fallback</i>}>
            <Child attempt={attempt} />
            {createPortal(<b style={{ display: 'inline' }}>portal</b>, target)}
          </React.Suspense>
        </React.Activity>,
      ))
    }
    try {
      await render('visible')
      const bold = target.querySelector('b')!
      expect(bold.style.display).toBe('inline')
      await render('hidden')
      expect(bold.style.display).toBe('none')
      suspended = true
      await render('hidden', 1)
      expect(bold.style.display).toBe('none')
      if (timing === 'before') {
        await render('visible', 1)
        expect(container.querySelector('i')?.textContent).toBe('fallback')
        expect(bold.style.display).toBe('none')
      }
      suspended = false
      await act(async () => resolve())
      if (timing === 'after') {
        expect(bold.style.display).toBe('none')
        await render('visible', 1)
      }
      expect(container.querySelector('i')).toBe(null)
      expect(target.querySelector('b')).toBe(bold)
      expect(bold.style.display).toBe('inline')
    } finally {
      await act(async () => root.unmount())
      container.remove()
      target.remove()
    }
  },
)
