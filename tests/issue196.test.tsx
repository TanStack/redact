import { expect, it, vi } from 'vitest'
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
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
