import { expect, it } from 'vitest'
import { act } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

for (const [kind, value] of [['function', () => {}], ['symbol', Symbol('value')]] as const) {
  for (const prop of ['checked', 'defaultChecked']) {
    it(`does not check an input with a ${kind} ${prop} value`, async () => {
      const input = <input type="checkbox" {...{ [prop]: value }} onChange={() => {}} />
      const html = renderToString(input)
      expect(html).not.toContain(' checked=')

      const host = document.createElement('div')
      host.innerHTML = html
      const node = host.querySelector('input')!
      expect(node.checked).toBe(false)
      node.checked = true
      const hydrated = hydrateRoot(host, input)
      await act(async () => {})
      expect(host.querySelector('input')).toBe(node)
      expect(node.defaultChecked).toBe(false)
      expect(node.checked).toBe(true)
      await act(() => hydrated.unmount())

      const root = createRoot(host)
      flushSync(() => root.render(input))
      expect(host.querySelector('input')!.checked).toBe(false)
      if (prop === 'checked') {
        flushSync(() => root.render(<input type="checkbox" checked onChange={() => {}} />))
        expect(host.querySelector('input')!.checked).toBe(true)
        flushSync(() => root.render(input))
        expect(host.querySelector('input')!.checked).toBe(false)
      }
      root.unmount()
    })
  }
}
