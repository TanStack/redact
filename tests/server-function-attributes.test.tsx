import { expect, it } from 'vitest'
import * as React from 'react'
import { renderToString } from 'react-dom/server'

// A function action must never be written into server HTML as source text.
it('does not write function values as server attributes', () => {
  async function save() { return 'secret-body' }
  const html = renderToString(
    <form action={save}>
      <button formAction={save} name="action" value="delete">Delete</button>
      <div data-fn={save as any} aria-label={(() => 'x') as any} />
    </form>,
  )
  expect(html).not.toContain('secret-body')
  expect(html).not.toContain('function')
})
