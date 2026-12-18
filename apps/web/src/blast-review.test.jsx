// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { burstSquare } from '../../../packages/rules/thrown-explosive.js'

test('Blast review · all four Core PDF p. 106 burst diagrams in each quadrant', () => {
  for (const [radius, widths] of [[5, [1]], [10, [2, 1]], [15, [3, 2, 1]], [20, [4, 3, 3, 1]]]) {
    for (let row = 1; row <= 5; row++) {
      for (let col = 1; col <= 5; col++) {
        expect(burstSquare(radius, col, row).inside).toBe(col <= (widths[row - 1] ?? 0))
      }
    }
  }
})

test('Blast review · after landing, include far edge and exclude near edge without rolling again', () => {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.special-attacks summary'))
  const view = root.querySelector('.thrown-explosive')
  click(view.querySelector('summary'))
  const [base, distance] = view.querySelectorAll('input')
  changeValue(base, '10')
  changeValue(distance, '5')
  click(view.querySelector('button'))
  const landing = view.querySelector('[role=status]').textContent
  expect(landing).toContain('Last landing')
  const panel = view.querySelector('.burst-square')
  click(panel.querySelector('summary'))
  const [radius, column, row] = panel.querySelectorAll('input')
  const status = () => panel.querySelector('[role=status]').textContent
  changeValue(radius, '5')
  expect(status()).toBe('Far corner 5 ft · Inside burst')
  changeValue(column, '2')
  expect(status()).toBe('Far corner 10 ft · Outside burst')
  changeValue(row, '2')
  changeValue(radius, '15')
  expect(status()).toBe('Far corner 15 ft · Inside burst')
  changeValue(row, '1.5')
  expect(status()).toContain('positive whole')
  expect(view.querySelector('[role=status]').textContent).toBe(landing)
})
