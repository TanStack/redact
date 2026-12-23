import { expect, it } from 'vitest'
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { renderToString } from 'react-dom/server'

it('renders numeric CSS custom properties without px on the server', () => {
  const html = renderToString(
    <span style={{ '--h': 262, width: 10, opacity: 0.5 }} />,
  )
  expect(html).toContain('--h:262;')
  expect(html).not.toContain('--h:262px')
  expect(html).toContain('width:10px;')
  expect(html).toContain('opacity:0.5;')
})

it('hydrates a numeric CSS custom property without replacing the server node', () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const tree = <span style={{ '--h': 262 }}>logo</span>
  container.innerHTML = renderToString(tree)
  const original = container.querySelector('span')
  const errors: unknown[] = []
  let root: ReturnType<typeof hydrateRoot> | undefined
  flushSync(() => {
    root = hydrateRoot(container, tree, { onRecoverableError: error => errors.push(error) })
  })
  try {
    expect(errors).toEqual([])
    expect(container.querySelector('span')).toBe(original)
    expect(original!.style.getPropertyValue('--h')).toBe('262')
  } finally {
    root!.unmount()
    container.remove()
  }
})
