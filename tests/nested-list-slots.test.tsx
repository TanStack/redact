import { afterEach, describe, expect, it } from 'vitest'
import * as React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { renderToString } from 'react-dom/server'

const roots: ReturnType<typeof createRoot>[] = []

afterEach(() => {
  for (const root of roots.splice(0)) {
    flushSync(() => root.unmount())
  }
  document.body.innerHTML = ''
})

function addContainer() {
  const container = document.createElement('div')
  document.body.append(container)
  return container
}

function setup() {
  const container = addContainer()
  const root = createRoot(container)
  roots.push(root)
  return { container, root }
}

describe('nested child array identity', () => {
  const listChanges = [
    [['a'], ['a', 'b']],
    [['a', 'b'], ['a']],
    [undefined, []],
    [null, ['a']],
  ] as const

  for (const [before, after] of listChanges) {
    it(`keeps a later field across ${JSON.stringify(before)} to ${JSON.stringify(after)}`, () => {
      const { container, root } = setup()
      let mounts = 0

      function Field() {
        const [value] = React.useState(() => ++mounts)
        return <input data-mount={value} aria-label="field" />
      }

      function App({ items }: { items: readonly string[] | null | undefined }) {
        return <div>{items?.map(id => <p key={id}>{id}</p>)}<Field /><button>end</button></div>
      }

      flushSync(() => root.render(<App items={before} />))
      const field = container.querySelector('input')!
      field.value = 'typed'
      field.focus()

      flushSync(() => root.render(<App items={after} />))
      expect(container.querySelector('input')).toBe(field)
      expect(field.value).toBe('typed')
      expect(document.activeElement).toBe(field)
      expect(mounts).toBe(1)
    })
  }

  it('keeps input state after a nested iterable changes length', () => {
    const { container, root } = setup()

    function App({ items }: { items: string[] }) {
      return <div>{new Set(items.map(id => <p key={id}>{id}</p>))}<input /></div>
    }

    flushSync(() => root.render(<App items={['a']} />))
    const field = container.querySelector('input')!
    field.value = 'typed'
    field.focus()

    flushSync(() => root.render(<App items={['a', 'b']} />))
    expect(container.querySelector('input')).toBe(field)
    expect(field.value).toBe('typed')
    expect(document.activeElement).toBe(field)
  })

  it('keeps a sibling input when a list inside the root iterable grows', () => {
    const { container, root } = setup()

    function App({ items }: { items: string[] }) {
      return <div>{new Set([items.map(id => <p key={id}>{id}</p>), <input />])}</div>
    }

    flushSync(() => root.render(<App items={['a']} />))
    const field = container.querySelector('input')!
    field.value = 'typed'
    field.focus()

    flushSync(() => root.render(<App items={['a', 'b']} />))
    expect(container.querySelector('input')).toBe(field)
    expect(field.value).toBe('typed')
    expect(document.activeElement).toBe(field)
  })

  it('keeps equal keys in separate nested lists', () => {
    const { container, root } = setup()

    function App({ left }: { left: boolean }) {
      return <div>{left ? [<input key="same" data-side="left" />] : []}{[<input key="same" data-side="right" />]}</div>
    }

    flushSync(() => root.render(<App left />))
    const right = container.querySelector('[data-side="right"]')
    flushSync(() => root.render(<App left={false} />))
    expect(container.querySelector('[data-side="right"]')).toBe(right)
  })

  it('clears both lists when they share keys and can refill them repeatedly', () => {
    const { container, root } = setup()
    const ids = ['x', 'y']

    function TwoLists({ items }: { items: string[] }) {
      return (
        <div>
          {items.map(id => <span className="left" key={id} />)}
          {items.map(id => <span className="right" key={id} />)}
        </div>
      )
    }

    const render = (items: string[]) => flushSync(() => root.render(<TwoLists items={items} />))
    const counts = () => [
      container.querySelectorAll('.left').length,
      container.querySelectorAll('.right').length,
    ]

    render(ids)
    expect(counts()).toEqual([2, 2])
    for (let cycle = 0; cycle < 3; cycle++) {
      render([])
      expect(counts()).toEqual([0, 0])
      render(ids)
      expect(counts()).toEqual([2, 2])
    }
  })

  it('keeps server markup and ids when hydrating nested lists', () => {
    function Row({ name }: { name: string }) {
      const id = React.useId()
      return <p id={id}>{name}</p>
    }

    function App() {
      return <div>{[<Row key="a" name="a" />, <Row key="b" name="b" />]}<Row name="c" /></div>
    }

    const container = addContainer()
    const app = <App />
    container.innerHTML = renderToString(app)
    const rows = [...container.querySelectorAll('p')]
    const ids = rows.map(row => row.id)
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(3)

    const errors: unknown[] = []
    flushSync(() => roots.push(hydrateRoot(container, app, { onRecoverableError: error => errors.push(error) })))
    const hydrated = [...container.querySelectorAll('p')]
    expect(hydrated.map(row => row.id)).toEqual(ids)
    hydrated.forEach((row, index) => expect(row).toBe(rows[index]))
    expect(errors).toEqual([])
  })
})
