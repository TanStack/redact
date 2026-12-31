import { expect, it, vi } from 'vitest'
import { createElement, useLayoutEffect } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { renderToString } from 'react-dom/server'

const invalidValues = [
  ['a symbol', Symbol('option')],
  ['a function', function invalidOptionValue() {}],
] as const

function option(value: unknown) {
  return createElement('option', { value }, 'Label')
}

it.each(invalidValues)('omits an option value attribute for %s on mount and update', (_name, value) => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const render = (value: unknown) => flushSync(() => root.render(option(value)))
  try {
    render(value)
    const node = container.querySelector('option')!
    expect(node.getAttribute('value')).toBeNull()
    expect(node.value).toBe('Label')
    render('valid')
    expect(node.value).toBe('valid')
    render(value)
    expect(node.getAttribute('value')).toBeNull()
    expect(node.value).toBe('Label')
  } finally {
    flushSync(() => root.unmount())
  }
})

it.each(invalidValues)('omits an option value attribute for %s in server markup', (_name, value) => {
  expect(renderToString(createElement('select', null, option(value)))).toBe(
    '<select><option>Label</option></select>',
  )
})

it.each([...invalidValues, ['false', false] as const])('adopts a matching option value attribute for %s', async (_name, value) => {
  const container = document.createElement('div')
  container.innerHTML = value === false ? '<option value="false">Label</option>' : '<option>Label</option>'
  const node = container.firstElementChild
  const errors: unknown[] = []
  const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
  let mounted!: () => void
  const ready = new Promise<void>(resolve => { mounted = resolve })
  function App() {
    useLayoutEffect(mounted, [])
    return option(value)
  }
  const root = hydrateRoot(container, createElement(App), { onRecoverableError: error => errors.push(error) })
  try {
    await ready
    expect(container.firstElementChild).toBe(node)
    expect(errors).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
    flushSync(() => root.unmount())
  }
})

it('uses explicit boolean values in server markup and selects the matching option', () => {
  expect(renderToString(createElement('select', { defaultValue: 'false' }, option(false), option(true)))).toBe(
    '<select><option value="false" selected="">Label</option><option value="true">Label</option></select>',
  )
})
