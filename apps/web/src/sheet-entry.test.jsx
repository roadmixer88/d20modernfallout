// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { render } from './test-dom.js'
import { SheetEntry } from './sheet-entry.jsx'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test.each([
  [false, 'Open the sheet over HTTPS'],
  [true, 'Update your browser'],
])('without a supported browser, secure context %s, leave saves untouched', (secure, title) => {
  vi.stubGlobal('isSecureContext', secure)
  vi.stubGlobal('crypto', secure ? {} : { randomUUID: vi.fn() })
  const read = vi.spyOn(Storage.prototype, 'getItem')
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const page = render(<SheetEntry />)
  expect(page.querySelector('h1').textContent).toBe(title)
  expect(page.textContent).toContain('original address')
  expect(page.querySelector('a').getAttribute('href')).toBe('/compendium/')
  expect(read).not.toHaveBeenCalled()
  expect(write).not.toHaveBeenCalled()
})

test('trusted contexts with UUID support open the sheet', () => {
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('crypto', { randomUUID: vi.fn() })
  expect(render(<SheetEntry />).querySelector('#preview-query')).toBeTruthy()
})
