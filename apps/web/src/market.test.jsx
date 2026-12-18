// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter } from './character-storage.js'
import { marketPrice, mastercraftPrice, robotCeiling } from '../../../packages/rules/market.js'

test('Market preview · mastercraft and individual PL prices stay separate from permission', () => {
  expect([0, 1, 2, 3].map(grade => mastercraftPrice(14, grade))).toEqual([14, 17, 20, 23])
  expect(mastercraftPrice(14, 4)).toBeUndefined()
  expect(mastercraftPrice(Number.MAX_SAFE_INTEGER, 1)).toBeUndefined()
  expect(marketPrice(14, 7, 5)).toEqual({ dc: 10 })
  expect(marketPrice(14, 7, 5, 'antique')).toEqual({ dc: 14 })
  expect(marketPrice(14, 5, 7)).toEqual({ permission: true })
  expect(marketPrice(14, 5, 7, 'routine')).toEqual({ dc: 14 })
  expect(marketPrice(14, 7, 8)).toEqual({ dc: 19 })
  expect(marketPrice(14, 7, 7)).toEqual({ dc: 14 })
  expect(marketPrice(14, 7, 6.5)).toBeUndefined()
  expect(robotCeiling(20, 8, 10)).toEqual({ total: 18, allowed: false })
})

test('Market preview · Gear compares custom, market and robot design costs without spending Wealth', async () => {
  const sheet = render(<CharacterSheet />)
  const before = loadCharacter(localStorage)
  await act(async () => changeValue(sheet.querySelector('#section'), 'gear'))
  click(sheet.querySelector('.transactions summary'))
  changeValue(sheet.querySelector('[aria-label="Transaction method"]'), 'market')
  const panel = sheet.querySelector('.market-preview')
  const set = (name, value) => changeValue(panel.querySelector('[name="' + name + '"]'), value)
  set('base', '14')
  set('grade', '3')
  expect(panel.textContent).toContain('Purchase DC 23')
  set('pricing', 'pl')
  set('base', '14')
  set('local', '7')
  set('item', '8')
  expect(panel.textContent).toContain('Comparison DC 19')
  expect(panel.textContent).toContain('Reference only')
  set('item', '7')
  expect(panel.textContent).toContain('named prototype')
  set('item', '6')
  expect(panel.textContent).toContain('rare salvage')
  set('pricing', 'robot')
  set('base', '20')
  set('average', '8')
  const buttons = panel.querySelectorAll('button')
  expect(buttons).toHaveLength(2)
  click(buttons[0])
  expect(panel.textContent).toContain('Downgrade the design to DC 18')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.55)
  try { click(buttons[1]) } finally { random.mockRestore() }
  expect(panel.textContent).toContain('Wealth check 20')
  expect(panel.textContent).toContain('Design within ceiling')
  set('average', '9')
  expect(panel.querySelector('[role=status]')).toBeNull()
  expect(loadCharacter(localStorage)).toEqual(before)
})
