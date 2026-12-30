import { expect, it } from 'vitest'
import { createElement, Fragment, StrictMode } from 'react'
import type { ReactNode } from 'react'
import { renderToReadableStream, renderToString } from 'react-dom/server'

function nestedText(): ReactNode {
  let node: ReactNode = 'inside'
  for (let depth = 0; depth < 8192; depth++) {
    node = createElement(depth % 2 === 0 ? Fragment : StrictMode, null, node)
  }
  return createElement('div', null, 'before', node, 'after')
}

it('renders deeply nested transparent wrappers without resetting text adjacency', () => {
  expect(renderToString(nestedText())).toBe('<div>before<!-- -->inside<!-- -->after</div>')
})

it('streams deeply nested transparent wrappers to completion', async () => {
  const stream = await renderToReadableStream(nestedText())
  await stream.allReady
  expect(await new Response(stream).text()).toBe('<div>before<!-- -->inside<!-- -->after</div>')
})

it('rejects circular transparent children', () => {
  const first = createElement(Fragment)
  const second = createElement(StrictMode, null, first)
  Object.assign(first.props, { children: second })
  expect(() => renderToString(createElement(Fragment, null, first))).toThrow(new RangeError('Circular children'))
})

it('renders deeply nested non-array iterables', () => {
  let node: Iterable<ReactNode> = new Set<ReactNode>(['inside'])
  for (let depth = 0; depth < 3500; depth++) node = new Set<ReactNode>([node])
  expect(renderToString(createElement('div', null, node))).toBe('<div>inside</div>')
})

it('does not recheck whether a nested element is iterable', () => {
  let reads = 0
  const child = createElement('span', null, 'child')
  Object.defineProperty(child, Symbol.iterator, {
    get() {
      if (++reads > 1) throw new Error('extra iterator read')
      return undefined
    },
  })
  expect(renderToString([child])).toBe('<span>child</span>')
  expect(reads).toBe(1)
})

it('reads a root array iterator only when it starts iterating', () => {
  let reads = 0
  const children = ['child']
  Object.defineProperty(children, Symbol.iterator, {
    get() {
      if (++reads > 1) throw new Error('extra iterator read')
      return Array.prototype[Symbol.iterator]
    },
  })
  expect(renderToString(children)).toBe('child')
  expect(reads).toBe(1)
})

it('skips nested booleans before reading an iterator', () => {
  const original = Object.getOwnPropertyDescriptor(Boolean.prototype, Symbol.iterator)
  Object.defineProperty(Boolean.prototype, Symbol.iterator, {
    configurable: true,
    get() { throw new Error('boolean iterator read') },
  })
  try {
    expect(renderToString([true, false, 'child'])).toBe('child')
  } finally {
    if (original) Object.defineProperty(Boolean.prototype, Symbol.iterator, original)
    else Reflect.deleteProperty(Boolean.prototype, Symbol.iterator)
  }
})
