import { afterEach, expect, it } from 'vitest'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal, flushSync } from 'react-dom'
const roots: Array<{ unmount(): void }> = []
afterEach(() => { for (const root of roots.splice(0)) flushSync(() => root.unmount()); document.body.innerHTML = '' })
const svg = 'http://www.w3.org/2000/svg', html = 'http://www.w3.org/1999/xhtml'
it('switches to HTML inside foreignObject and back to SVG for nested SVG and siblings', () => {
  const container = document.createElement('div'); document.body.appendChild(container)
  const root = createRoot(container); roots.push(root)
  flushSync(() => root.render(<svg><foreignObject><div data-host="html"><span>emoji</span><svg><circle /></svg></div></foreignObject><circle data-host="sibling" /></svg>))
  expect(container.querySelector('foreignObject')!.namespaceURI).toBe(svg)
  expect(container.querySelector('div')!.namespaceURI).toBe(html)
  expect(container.querySelector('span')!.namespaceURI).toBe(html)
  expect(container.querySelector('div svg')!.namespaceURI).toBe(svg)
  expect(container.querySelector('div circle')!.namespaceURI).toBe(svg)
  expect(container.querySelector('[data-host="sibling"]')!.namespaceURI).toBe(svg)
})
it('uses the physical namespace for a root or portal into a foreignObject', () => {
  const shell = document.createElementNS(svg, 'svg'), target = document.createElementNS(svg, 'foreignObject')
  shell.appendChild(target); document.body.appendChild(shell)
  const root = createRoot(target); roots.push(root)
  flushSync(() => root.render(<div>root</div>))
  expect(target.firstElementChild!.namespaceURI).toBe(html)
  const container = document.createElement('div'); document.body.appendChild(container)
  const portal = createRoot(container); roots.push(portal)
  flushSync(() => portal.render(createPortal(<span>portal</span>, target)))
  expect(target.querySelector('span')!.namespaceURI).toBe(html)
})
