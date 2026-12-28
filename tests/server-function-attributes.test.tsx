import { expect, it } from 'vitest'
import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

const blocked = 'javascript:throw new Error(\'React form unexpectedly submitted.\')'

// Like React 19.3.1, a function action must never be written into server HTML
// as source text, and native submission is blocked until hydration.
it('blocks native submission for function form actions in server HTML', () => {
  async function save() { return 'secret-body' }
  const html = renderToString(
    <form action={save}>
      <button formAction={save} value="delete">Delete</button>
      <input type="submit" formAction={save} />
    </form>,
  )
  expect(html).not.toContain('secret-body')
  expect(html).not.toContain('function')
  const c = document.createElement('div')
  c.innerHTML = html
  expect(c.querySelector('form')!.getAttribute('action')).toBe(blocked)
  expect(c.querySelector('button')!.getAttribute('formaction')).toBe(blocked)
  expect(c.querySelector('input')!.getAttribute('formaction')).toBe(blocked)
})

it('keeps string action URLs', () => {
  const html = renderToString(<form action="/save"><button formAction="/other">Go</button></form>)
  const c = document.createElement('div')
  c.innerHTML = html
  expect(c.querySelector('form')!.getAttribute('action')).toBe('/save')
  expect(c.querySelector('button')!.getAttribute('formaction')).toBe('/other')
})

it('hydrates a function action from the blocked server attribute and submits it', async () => {
  const calls: string[] = []
  const save = (data: FormData) => { calls.push(String(data.get('q'))) }
  const App = () => <form action={save}><input name="q" defaultValue="hi" /><button>Go</button></form>
  const c = document.createElement('div')
  c.innerHTML = renderToString(<App />)
  document.body.append(c)
  const errors: unknown[] = []
  flushSync(() => { hydrateRoot(c, <App />, { onRecoverableError: e => errors.push(e) }) })
  expect(errors).toEqual([])
  expect(c.querySelector('form')!.hasAttribute('action')).toBe(false)
  c.querySelector('button')!.click()
  await Promise.resolve()
  expect(calls).toEqual(['hi'])
  c.remove()
})
