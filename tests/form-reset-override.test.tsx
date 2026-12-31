import { expect, it, vi } from 'vitest'
import { flushSync, requestFormReset, useFormStatus } from 'react-dom'
import { createRoot } from 'react-dom/client'

it.each(['action', 'request'])('calls a form reset override for %s resets', async mode => {
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() => root.render(<form action={() => {}}><input defaultValue="original" /></form>))
    const form = container.querySelector('form')!
    const input = container.querySelector('input')!
    const nativeReset = form.reset
    const reset = vi.fn(function(this: HTMLFormElement) {
      nativeReset.call(this)
    })
    const shadowCall = vi.fn()
    Object.assign(reset, { call: shadowCall })
    form.reset = reset
    input.value = 'edited'

    if (mode === 'action')
      form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))
    else
      requestFormReset(form)

    await vi.waitFor(() => expect(input.value).toBe('original'))
    expect(shadowCall).not.toHaveBeenCalled()
    expect(reset).toHaveBeenCalledTimes(1)
    expect(reset.mock.contexts).toEqual([form])
  } finally {
    root.unmount()
  }
})

it('keeps a new submission pending when a reset override submits again', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  let finish!: () => void
  const pending = new Promise<void>(resolve => { finish = resolve })
  let submissions = 0

  function Status() {
    return <output>{useFormStatus().pending ? 'pending' : 'idle'}</output>
  }

  try {
    flushSync(() => root.render(
      <form action={() => { if (++submissions === 2) return pending }}><Status /></form>,
    ))
    const form = container.querySelector('form')!
    const status = container.querySelector('output')!
    const submit = () => form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))
    const reset = form.reset
    form.reset = function() {
      form.reset = reset
      submit()
    }

    submit()
    await vi.waitFor(() => expect(submissions).toBe(2))
    expect(status.textContent).toBe('pending')
    finish()
    await vi.waitFor(() => expect(status.textContent).toBe('idle'))
  } finally {
    finish()
    root.unmount()
  }
})
