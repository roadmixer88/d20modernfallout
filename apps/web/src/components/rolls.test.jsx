// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from '../pages/test-sheet.jsx'
import { saveCharacter } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { changeValue, click, render } from '../test-dom.js'

test('a long history pages through every result and returns to the latest roll without losing the custom formula', () => {
  const sheet = render(<CharacterSheet />)
  const panel = sheet.querySelector('.roll-history')
  const labels = () => [...panel.querySelectorAll('.roll-label')].map(node => node.textContent)
  const toggle = panel.querySelector('[aria-expanded]')
  click(panel.querySelector('summary'))
  const formula = panel.querySelector('input')
  changeValue(formula, '2d8+3')
  click(sheet.querySelector('[aria-label="Roll Strength"]'))
  const roll = sheet.querySelector('[aria-label="Roll Dexterity"]')
  act(() => { for (let i = 0; i < 500; i++) roll.click() })
  const page = panel.querySelector('.roll-pages')
  expect(page.options).toHaveLength(21)
  expect(labels()).toHaveLength(25)
  page.focus()
  changeValue(page, '500')
  expect(document.activeElement).toBe(page)
  expect(labels()).toEqual(['Strength'])
  expect(panel.querySelector('.roll-breakdown').textContent).toContain('1d20')
  click(sheet.querySelector('[aria-label="Roll Wisdom"]'))
  expect(page.value).toBe('0')
  expect(labels()[0]).toBe('Wisdom')
  toggle.focus()
  click(toggle)
  expect(labels()).toEqual([])
  expect(document.activeElement).toBe(toggle)
  click(roll)
  expect(panel.querySelector('.sr-only').textContent).toContain('Roll 503,')
  click(toggle)
  expect(labels()[0]).toBe('Dexterity')
  expect(formula.value).toBe('2d8+3')
  expect(formula.closest('details').open).toBe(true)
})

test('older pages and collapse preserve the latest action warning without exposing it on another roll', () => {
  const actor = { ...sampleCharacter, created: true, actionPoints: 2 }
  saveCharacter(localStorage, { ...actor, id: 'ally', name: 'Sky', classes: [{ name: 'Field Officer', levels: 10 }] })
  saveCharacter(localStorage, { ...actor, id: 'hero' })
  const storage = { getItem: key => localStorage.getItem(key), setItem: () => { throw Error('quota') } }
  const sheet = render(<CharacterSheet storage={storage} />)
  const panel = sheet.querySelector('.roll-history')
  const toggle = panel.querySelector('[aria-expanded]')
  const roll = sheet.querySelector('[aria-label="Roll Dexterity"]')
  act(() => { for (let i = 0; i < 26; i++) roll.click() })
  const action = () => [...panel.querySelectorAll('button')].find(button => button.textContent === 'Action Trust · Sky')
  click(action())
  expect(panel.textContent).toMatch(/session/i)
  changeValue(panel.querySelector('.roll-pages'), '25')
  expect(action()).toBeUndefined()
  click(toggle)
  click(toggle)
  expect(action().disabled).toBe(true)
  expect(panel.textContent).toMatch(/session/i)
  click(roll)
  expect(panel.textContent).not.toMatch(/session/i)
})
