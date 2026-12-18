// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'

function review() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.grapple-review')
  click(panel.querySelector('summary'))
  return {
    choose: (i, value) => changeValue(panel.querySelectorAll('select')[i], String(value)),
    enter: (i, value) => changeValue(panel.querySelectorAll('input')[i], value),
    status: () => panel.querySelector('[role=status]').textContent,
    sizes: [...panel.querySelectorAll('select')[1].options].map(o => o.textContent),
  }
}

test('Grapple review · size replaces attack size and the two-category restriction applies to hold only', () => {
  const { choose, enter, status, sizes } = review()
  expect(sizes.map(s => Number(s.match(/\((.*)\)/)[1].replace('−', '-')))).toEqual([-16, -12, -8, -4, 0, 4, 8, 12, 16])
  choose(2, 6)
  expect(status()).toContain('Grab allowed. Initial hold automatically fails')
  choose(1, 5)
  enter(0, '11')
  enter(1, '10')
  expect(status()).toContain('Enter the square')
  choose(0, 'Pin')
  expect(status()).toContain('Enter whole')
  enter(0, '11')
  enter(1, '10')
  expect(status()).toContain('one round')
})

test('Grapple review · pin escape, highest opponent and rope DC (CORE-06)', () => {
  const { choose, enter, status } = review()
  choose(0, 'Escape pin')
  enter(0, '15')
  enter(1, '12')
  expect(status()).toContain('still grappling')
  choose(0, 'Escape grapple')
  enter(0, '15')
  enter(1, '8,16,12')
  expect(status()).toContain('failed')
  enter(1, '8,15,12')
  expect(status()).toContain('Tied')
  enter(1, '8,14,12')
  expect(status()).toContain('Escaped')
  choose(0, 'Ropes')
  expect(status()).toContain('Enter')
  enter(0, '13')
  expect(status()).toBe('Escape Artist DC 23')
})
