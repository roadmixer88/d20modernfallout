// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { render, click, changeValue } from './test-dom.js'

function lookup() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.action-reference')
  click(panel.querySelector('summary'))
  const select = panel.querySelector('select')
  return name => {
    changeValue(select, [...select.options].find(option => option.textContent.endsWith(' · ' + name)).value)
    return panel.querySelector('[role=status]').textContent
  }
}

test('Action timing · split a task, trade remaining attacks and check special timing', () => {
  const action = lookup()
  expect(action('Start/complete full-round action')).toMatch(/move action at the end.*first action next turn/)
  expect(action('Full attack')).toMatch(/After the first attack.*remaining attacks.*already stepped.*cannot travel/)
  for (const name of ['Use a feat', 'Use a skill that takes an attack action', 'Use a skill that takes a move action', 'Use a skill that takes a full round']) {
    expect(action(name)).toMatch(/feat, skill or talent.*GM sets timing and provocation/)
  }
})

test('Action timing · compare threatened movement, withdrawal, running and firing in place', () => {
  const action = lookup()
  expect(action('Move your speed')).toMatch(/first threatened square.*Withdraw.*Run/)
  expect(action('Withdraw')).toMatch(/double speed.*starting square.*Later threatened squares can still provoke/)
  expect(action('Run')).toMatch(/four times speed in a straight line.*No extra 5-foot step/)
  expect(action('Attack (ranged)')).toMatch(/threatened square.*stay put/)
})
