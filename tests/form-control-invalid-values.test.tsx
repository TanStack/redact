/**
 * React's client renders a function or symbol `value` / `defaultValue` on
 * form controls as an empty string (react/react#11734). A symbol used to
 * throw while stringifying, and a function showed its source text.
 */
import { describe, it, expect } from 'vitest'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

function mount(element: React.ReactElement) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  flushSync(() => root.render(element))
  return { container, root }
}

const invalid: Array<[string, unknown]> = [
  ['function', function source() { return 'secret' }],
  ['symbol', Symbol('value')],
]

describe('form controls with function or symbol values', () => {
  for (const [name, value] of invalid) {
    it(`renders a ${name} input value as empty`, () => {
      const { container, root } = mount(<input value={value as any} onChange={() => {}} />)
      const input = container.querySelector('input')!
      expect(input.value).toBe('')
      flushSync(() => root.render(<input value="next" onChange={() => {}} />))
      expect(input.value).toBe('next')
      flushSync(() => root.render(<input value={value as any} onChange={() => {}} />))
      expect(input.value).toBe('')
      root.unmount()
    })

    it(`renders a ${name} input defaultValue as empty`, () => {
      const { container, root } = mount(<input defaultValue={value as any} />)
      expect(container.querySelector('input')!.value).toBe('')
      root.unmount()
    })

    it(`renders a ${name} textarea value as empty`, () => {
      const { container, root } = mount(<textarea value={value as any} onChange={() => {}} />)
      const textarea = container.querySelector('textarea')!
      expect(textarea.value).toBe('')
      flushSync(() => root.render(<textarea value="next" onChange={() => {}} />))
      expect(textarea.value).toBe('next')
      flushSync(() => root.render(<textarea value={value as any} onChange={() => {}} />))
      expect(textarea.value).toBe('')
      root.unmount()
    })

    it(`selects the empty option for a ${name} select value`, () => {
      const { container, root } = mount(
        <select value={value as any} onChange={() => {}}>
          <option value="a">a</option>
          <option value="">empty</option>
        </select>,
      )
      expect(container.querySelector('select')!.value).toBe('')
      root.unmount()
    })
  }
})

describe('hydrating form controls with function or symbol values', () => {
  for (const [name, value] of invalid) {
    for (const prop of ['value', 'defaultValue'] as const) {
      it(`hydrates a ${name} input ${prop} as empty`, async () => {
        const { hydrateRoot } = await import('react-dom/client')
        const container = document.createElement('div')
        container.innerHTML = '<input/>'
        document.body.appendChild(container)
        const props: any = { [prop]: value }
        if (prop === 'value') props.onChange = () => {}
        const root = hydrateRoot(container, <input {...props} />)
        await new Promise(resolve => setTimeout(resolve, 0))
        flushSync(() => {})
        const input = container.querySelector('input')!
        expect(input.value).toBe('')
        expect(input.getAttribute('value') ?? '').toBe('')
        root.unmount()
      })
    }

    it(`renders a ${name} textarea defaultValue as empty`, () => {
      const { container, root } = mount(<textarea defaultValue={value as any} />)
      expect(container.querySelector('textarea')!.value).toBe('')
      root.unmount()
    })
  }
})
