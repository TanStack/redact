import { act, createElement, createRef, forwardRef, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

it.each([false, true])('uses React props identity on local updates (ref supplied: %s)', async withRef => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const ref = createRef<HTMLDivElement>()
  const seen: Array<{ label: string }> = []
  const effect = vi.fn()
  let update!: (count: number) => void

  const Component = forwardRef<HTMLDivElement, { label: string }>((props, forwarded) => {
    const [count, setCount] = useState(0)
    update = setCount
    seen.push(props)
    useEffect(() => { effect() }, [props])
    return createElement('div', { ref: forwarded }, props.label + count)
  })
  const element = createElement(Component, withRef ? { label: 'Count ', ref } : { label: 'Count ' })

  try {
    await act(() => root.render(element))
    await act(() => update(1))
    await act(() => update(2))
    expect(container.textContent).toBe('Count 2')
    expect(seen).toHaveLength(3)
    expect(seen.every(props => props.label === 'Count ' && !('ref' in props))).toBe(true)
    expect(new Set(seen).size).toBe(withRef ? 3 : 1)
    expect(effect).toHaveBeenCalledTimes(withRef ? 3 : 1)
    expect(ref.current).toBe(withRef ? container.firstChild : null)
  } finally {
    await act(() => root.unmount())
  }
})
