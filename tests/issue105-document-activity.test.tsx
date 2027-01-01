import { expect, it } from 'vitest'
import { Activity, Fragment } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

it('keeps a document visible when switching between retained root layouts', () => {
  const doc = document.implementation.createHTMLDocument('Locale layouts')
  const errors: unknown[] = []
  const root = createRoot(doc, { onUncaughtError: error => errors.push(error) })
  const html = doc.documentElement
  const body = doc.body

  function render(locale: string) {
    flushSync(() => root.render(<Fragment>
      {['it', 'en'].filter(lang => lang === 'it' || locale === 'en').map(lang =>
        <Activity key={lang} mode={lang === locale ? 'visible' : 'hidden'}>
          <html lang={lang}><head /><body><main data-locale={lang}>{lang}</main></body></html>
        </Activity>,
      )}
    </Fragment>))
  }

  try {
    render('it')
    render('en')
    expect(errors).toEqual([])
    expect(doc.documentElement).toBe(html)
    expect(doc.body).toBe(body)
    expect(html.style.display).toBe('')
    expect(body.style.display).toBe('')
    expect(doc.querySelector<HTMLElement>('[data-locale="it"]')?.style.display).toBe('none')
    expect(doc.querySelector<HTMLElement>('[data-locale="en"]')?.style.display).toBe('')
    render('it')
    expect(errors).toEqual([])
    expect(doc.querySelector<HTMLElement>('[data-locale="it"]')?.style.display).toBe('')
    expect(doc.querySelector('[data-locale="en"]')).toBeNull()
  } finally {
    flushSync(() => root.unmount())
  }
})

it('still hides ordinary SVG nodes with a document shell tag name', () => {
  const doc = document.implementation.createHTMLDocument('SVG namespace')
  const root = createRoot(doc)

  function render(mode: 'visible' | 'hidden') {
    flushSync(() => root.render(
      <html><head /><body><svg>
        <Activity mode={mode}><head data-svg-node="" /></Activity>
      </svg></body></html>,
    ))
  }

  try {
    render('visible')
    const node = doc.querySelector<SVGElement>('[data-svg-node]')
    expect(node?.namespaceURI).toBe('http://www.w3.org/2000/svg')
    render('hidden')
    expect(node?.style.display).toBe('none')
  } finally {
    flushSync(() => root.unmount())
  }
})
