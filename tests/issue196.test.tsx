import { expect, it, vi } from 'vitest'
import * as React from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { flushSync } from 'react-dom'

it('retains server nodes, ids and pre-hydration input on an attribute-only mismatch', () => {
  const container = document.createElement('div')
  container.innerHTML = '<main><button aria-describedby="server">Sort</button><label for="_R_0_">Name</label><input id="_R_0_"></main>'
  document.body.append(container)
  const button = container.querySelector('button')!
  const input = container.querySelector('input')!
  input.value = 'typed before hydration'
  const errors: unknown[] = []
  const warning = vi.spyOn(console, 'error').mockImplementation(() => {})
  function App({ description }: { description: string }) {
    const id = React.useId()
    return <main><button aria-describedby={description}>Sort</button><label htmlFor={id}>Name</label><input id={id} /></main>
  }
  const root = hydrateRoot(container, <App description="client" />, {
    identifierStrategy: 'react',
    onRecoverableError: error => errors.push(error),
  })
  try {
    expect(errors).toEqual([])
    expect(warning).toHaveBeenCalled()
    expect(container.querySelector('button')).toBe(button)
    expect(container.querySelector('input')).toBe(input)
    expect(input.id).toBe('_R_0_')
    expect(container.querySelector('label')!.htmlFor).toBe(input.id)
    expect(input.value).toBe('typed before hydration')
    expect(button.getAttribute('aria-describedby')).toBe('server')
    flushSync(() => root.render(<App description="next" />))
    expect(button.getAttribute('aria-describedby')).toBe('next')
    expect(container.querySelector('input')).toBe(input)
    expect(input.value).toBe('typed before hydration')
  } finally {
    root.unmount()
    container.remove()
    warning.mockRestore()
  }
})

it('applies the client input name during hydration, like React', () => {
  const container = document.createElement('div')
  container.innerHTML = '<form><input type="radio" name="server" value="a"><input type="radio" name="server" value="b"></form>'
  document.body.append(container)
  const [first, second] = [...container.querySelectorAll('input')] as [HTMLInputElement, HTMLInputElement]
  const warning = vi.spyOn(console, 'error').mockImplementation(() => {})
  const root = hydrateRoot(container, <form><input type="radio" name="client" value="a" /><input type="radio" name="client" value="b" /></form>, {
    onRecoverableError: () => {},
  })
  try {
    expect(container.querySelectorAll('input')[0]).toBe(first)
    expect(first.name).toBe('client')
    expect(second.name).toBe('client')
  } finally {
    root.unmount()
    container.remove()
    warning.mockRestore()
  }
})

it.each([true, false, () => {}])('keeps the server input name when the client name is %s', async name => {
  const container = document.createElement('div')
  container.innerHTML = '<input name="server">'
  document.body.append(container)
  const input = container.querySelector('input')!
  const warning = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root: Root | undefined
  try {
    await React.act(async () => {
      root = hydrateRoot(container, <input name={name} />)
    })
    expect(container.querySelector('input')).toBe(input)
    expect(input.name).toBe('server')
  } finally {
    root?.unmount()
    container.remove()
    warning.mockRestore()
  }
})

it.each(['submit', 'reset'])('retains an uncontrolled %s button name with a client default value', async type => {
  const container = document.createElement('div')
  container.innerHTML = `<input type="${type}" name="server">`
  document.body.append(container)
  const input = container.querySelector('input')!
  const warning = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root: Root | undefined
  try {
    await React.act(async () => {
      root = hydrateRoot(container, <input type={type} name="client" defaultValue="client default" />)
    })
    expect(container.querySelector('input')).toBe(input)
    expect(input.name).toBe('server')
  } finally {
    root?.unmount()
    container.remove()
    warning.mockRestore()
  }
})
