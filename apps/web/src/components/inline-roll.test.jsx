// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { click, render } from '../test-dom.js'
import { DiceText, SheetRoll } from './inline-roll.jsx'

test('links each valid formula without absorbing another die or a book title', () => {
  const record = vi.fn()
  const text = 'd20 Modern · 2d6 + 3, 1d8 + 1d4, D10−2, d20. Ignore 101d6, 1d1 and id2d4.'
  const page = render(<SheetRoll.Provider value={record}><DiceText>{text}</DiceText></SheetRoll.Provider>)
  expect(page.textContent).toBe(text)
  const links = [...page.querySelectorAll('button')]
  expect(links.map(link => link.textContent)).toEqual(['2d6 + 3', '1d8', '1d4', 'D10−2', 'd20'])
  click(links[3])
  expect(record).toHaveBeenCalledExactlyOnceWith({ label: 'D10−2', dice: 'D10−2', modifier: 0 })
})
