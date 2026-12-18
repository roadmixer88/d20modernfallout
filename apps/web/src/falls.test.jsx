// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { fall } from '../../../packages/rules/falls.js'

function panel() {
  const sheet = render(<CharacterSheet />)
  changeValue(sheet.querySelector('#section'), 'campaign')
  const view = sheet.querySelector('.falls')
  click(view.querySelector('summary'))
  return view
}

test('Falls review · Tumble changes effective distance and save before gravity cap', () => {
  const view = panel()
  const [distance, tumble] = view.querySelectorAll('input')
  const gravity = view.querySelectorAll('select')[1]
  changeValue(distance, '30')
  expect(view.textContent).toContain('3d6 damage · Reflex DC 13')
  click(tumble)
  expect(view.textContent).toContain('2d6 damage · Reflex DC 12')
  changeValue(distance, '250')
  changeValue(gravity, 'Low')
  expect(view.textContent).toContain('20d4 damage · Reflex DC 34')
  changeValue(gravity, 'High')
  expect(view.textContent).toContain('20d8 damage')
  changeValue(distance, '10')
  expect(view.textContent).toContain('No damage')
})

test('Falls review · object sizes, initial damage cap and failed save pin boundary', () => {
  const view = panel()
  const distance = view.querySelector('input')
  const item = view.querySelector('select')
  changeValue(distance, '10')
  const initial = ['0', '1', '1d3', '1d4', '1d6', '2d6', '4d6', '8d6', '10d6']
  initial.forEach((dice, object) => {
    expect(fall({ feet: 10, object, target: 4 }).dice).toBe(dice)
    expect(fall({ feet: 300, object, target: 4 }).dice).toBe(object ? '20d6' : '0')
  })
  changeValue(item, '7')
  changeValue(distance, '130')
  expect(view.textContent).toContain('20d6 damage · Reflex DC 30')
  const margin = view.querySelectorAll('input')[1]
  changeValue(margin, '9')
  expect(view.textContent).not.toContain('Pinned')
  changeValue(margin, '10')
  expect(view.textContent).toContain('Strength DC 40 or Escape Artist DC 20')
  changeValue(view.querySelectorAll('select')[1], '5')
  expect(view.textContent).not.toContain('Pinned')
  changeValue(item, '2')
  changeValue(distance, '20')
  expect(view.textContent).toContain('1d3 + 1d6')
})
