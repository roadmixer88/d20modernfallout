// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'

test('Weather review · personal clothing and recurring heat or cold checks (Core PDF p. 214)', () => {
  const root = render(<CharacterSheet />)
  const panel = [...root.querySelectorAll('summary')].find(s => s.textContent.includes('Weather exposure')).closest('details')
  click(panel.querySelector('summary'))
  const toggle = text => click([...panel.querySelectorAll('label')].find(l => l.textContent.includes(text)).querySelector('input'))
  const roll = () => {
    click(panel.querySelector('.roll-button'))
    return root.querySelector('.roll-entry').textContent
  }
  toggle('Heat or cold')
  toggle('Heavy clothing')
  expect(panel.textContent).toContain('Every 1 hour · Fortitude DC 15 · Failure deals 1d4')
  expect(roll()).toContain('Heavy clothing or armor−4')
  const prior = panel.querySelector('[name=priorWeather]')
  changeValue(prior, '3')
  changeValue(panel.querySelector('[name=climate]'), 'Searing heat')
  expect(panel.textContent).toContain('Every 10 minutes · Fortitude DC 18 · Failure deals 1d6')
  toggle('Extreme cold')
  expect(roll()).toContain('Heavy clothing or armor+4')
  changeValue(prior, '-1')
  expect(panel.textContent).toContain('nonnegative whole')
  toggle('Extreme cold')
  toggle('Heat or cold')
  expect(roll()).not.toContain('Heavy clothing')
})
