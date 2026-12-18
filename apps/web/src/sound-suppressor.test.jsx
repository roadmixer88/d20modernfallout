// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'

test('Weapon suppressor · only an approved named ranged prototype adjusts purchase and firing DCs (Future p. 74)', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true })
  const before = loadCharacter(localStorage).inventory
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const panel = root.querySelector('.sound-suppressor')
  click(panel.querySelector('summary'))
  const field = name => panel.querySelector('[name="' + name + '"]')
  changeValue(field('purchase'), '17')
  changeValue(field('listen'), '-10')
  changeValue(field('designation'), 'Echo')
  expect(field('approved').disabled).toBe(true)
  click(field('ranged'))
  expect(panel.querySelector('[role=status]')).toBeNull()
  click(field('approved'))
  expect(panel.textContent).toContain('Purchase DC (+3) · 20')
  expect(panel.textContent).toContain('Listen DC for firing (+10) · 0')
  expect(panel.textContent).toContain('Other sounds retain their usual DCs')
  changeValue(field('listen'), '2.5')
  expect(panel.textContent).toContain('Enter a whole number')
  changeValue(field('designation'), 'Echo II')
  expect(field('approved').checked).toBe(false)
  expect(panel.querySelector('[role=status]')).toBeNull()
  expect(loadCharacter(localStorage).inventory).toEqual(before)
})
