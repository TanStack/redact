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

    for (const type of ['submit', 'reset']) {
      it(`restores the native ${type} label for a ${name} defaultValue`, () => {
        const { container, root } = mount(<input type={type} defaultValue="initial" />)
        const input = container.querySelector('input')!
        flushSync(() => root.render(<input type={type} defaultValue="custom" />))
        expect(input.getAttribute('value')).toBe('custom')
        flushSync(() => root.render(<input type={type} defaultValue={value as any} />))
        expect(input.getAttribute('value')).toBeNull()
        root.unmount()
      })
    }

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

    for (const prop of ['value', 'defaultValue'] as const) {
      it(`leaves a multiple select empty for a ${name} ${prop}`, () => {
        const render = (next: unknown) => (
          <select multiple {...{ [prop]: next }} onChange={() => {}}>
            <option value="a">a</option>
            <option value="">empty</option>
          </select>
        )
        const { container, root } = mount(render(value))
        const select = container.querySelector('select')!
        expect(select.selectedOptions).toHaveLength(0)
        if (prop === 'value') {
          flushSync(() => root.render(render(['a'])))
          expect(Array.from(select.selectedOptions, option => option.value)).toEqual(['a'])
          flushSync(() => root.render(render(value)))
          expect(select.selectedOptions).toHaveLength(0)
        }
        root.unmount()
      })
    }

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

it('matches React when an uppercase submit type gets an empty defaultValue', () => {
  const { container, root } = mount(<input type="SUBMIT" defaultValue="initial" />)
  const input = container.querySelector('input')!
  flushSync(() => root.render(<input type="SUBMIT" defaultValue="custom" />))
  expect(input.getAttribute('value')).toBe('custom')
  flushSync(() => root.render(<input type="SUBMIT" defaultValue="" />))
  expect(input.getAttribute('value')).toBe('')
  root.unmount()
})

it('preserves an equivalent number spelling before normalizing the value', () => {
  const { container, root } = mount(<input type="number" value={3} onChange={() => {}} />)
  const input = container.querySelector('input')!
  const value = Object.assign(function numberValue() {}, { valueOf: () => 3 })
  flushSync(() => root.render(<input type="number" value={value as any} onChange={() => {}} />))
  expect(input.value).toBe('3')
  expect(input.defaultValue).toBe('3')
  root.unmount()
})

describe('array-like values on multiple selects', () => {
  for (const prop of ['value', 'defaultValue'] as const) {
    it(`reads the indexed entries of a function supplied as ${prop}`, () => {
      const value = Object.assign(function indexed(_entry: unknown) {}, { 0: 'a' })
      const { container, root } = mount(
        <select multiple {...{ [prop]: value }} onChange={() => {}}>
          <option value="a">a</option>
          <option value="">empty</option>
        </select>,
      )
      expect(Array.from(container.querySelector('select')!.selectedOptions, option => option.value)).toEqual(['a'])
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
        container.innerHTML = '<input value="server value"/>'
        const serverInput = container.querySelector('input')!
        let hydratedInput: HTMLInputElement | null = null
        document.body.appendChild(container)
        const props: any = { [prop]: value, ref: (input: HTMLInputElement | null) => { hydratedInput = input } }
        if (prop === 'value') props.onChange = () => {}
        const root = hydrateRoot(container, <input {...props} />)
        await new Promise(resolve => setTimeout(resolve, 0))
        flushSync(() => {})
        expect(hydratedInput).toBe(serverInput)
        expect(serverInput.defaultValue).toBe('')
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
