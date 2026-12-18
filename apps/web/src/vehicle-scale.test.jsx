// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { changeValue, click, render } from './test-dom.js'
import { CharacterSheet } from './pages/test-sheet.jsx'

test('Vehicle scale · preview attack distances on foot and between vehicles without changing speed', () => {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  const speed = [...root.querySelectorAll('select')].find(select => select.textContent.includes('All-out'))
  changeValue(speed, 'Street')
  const panel = root.querySelector('.vehicle-scale')
  click(panel.querySelector('summary'))
  expect(panel.textContent).toMatch(/at least a move action.*copilot may aid the driver as a move action/)
  const input = panel.querySelector('input')
  const range = () => panel.querySelector('[role=status]').textContent
  expect(panel.textContent).toContain('range from the weapon')
  changeValue(input, '3')
  expect(range()).toContain('15 ft')
  changeValue(panel.querySelector('select'), 'chase')
  expect(range()).toContain('150 ft')
  changeValue(input, '0')
  expect(range()).toContain('20 ft')
  for (const value of ['-1', '1.5', '']) {
    changeValue(input, value)
    expect(range()).toContain('whole number')
  }
  expect(speed.value).toBe('Street')
  changeValue(speed, '')
  expect(root.querySelector('.vehicle-scale')).toBeNull()
})
