// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { coverCheck, mayRetry } from '../../../packages/rules/cover.js'

test('Cover review · independent degrees, blocked attacks and guessed squares', () => {
  for (const [cover, bonus, reflex] of [[0, 0, 0], [1, 2, 1], [2, 4, 2], [3, 7, 3], [4, 10, 4], [5, null, null]]) {
    for (let concealment = 0; concealment <= 5; concealment++) {
      const result = coverCheck({ cover, concealment, defense: 12, natural: 'hit' })
      expect(result).toMatchObject({ bonus, reflex, chance: concealment * 10 })
      expect(Boolean(result.reaches)).toBe(cover < 5 && concealment < 5)
    }
  }
  const target = { cover: 1, concealment: 5, located: true, defense: 12, attack: 14 }
  expect(coverCheck(target).reaches).toBe(true)
  expect(coverCheck({ ...target, natural: 'miss' }).reaches).toBeUndefined()
  const mutant = { mutations: ['Hypersensitivity'] }
  expect(mayRetry(mutant, true, 50, 50)).toBe(true)
  expect(mayRetry(mutant, false, 50, 50)).toBe(false)
  expect(mayRetry(mutant, true, 50, 51)).toBe(false)
})

test('Cover review · an intervening creature is struck only when its Defense is exceeded', () => {
  const situation = { cover: 2, concealment: 0, defense: 16, creature: true, attack: 19 }
  expect(coverCheck({ ...situation, intervening: 18 }).message).toContain('creature takes the hit')
  expect(coverCheck({ ...situation, intervening: 19 }).reaches).toBeUndefined()
  expect(coverCheck({ ...situation, intervening: 21, dodged: true }).reaches).toBe(true)
  expect(coverCheck({ ...situation, attack: 15, intervening: 12 }).message).toContain('Miss even without')
})

test('Cover review · wall and haze, one melee reroll and nine-tenths area protection in Combat', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'blind-fight', feats: [{ name: 'Blind-Fight' }] })
  const sheet = render(<CharacterSheet />)
  await act(async () => changeValue(sheet.querySelector('#section'), 'combat'))
  const panel = sheet.querySelector('.cover-check')
  click(panel.querySelector('summary'))
  const [cover, concealment] = panel.querySelectorAll('select')
  const [defense, attack] = panel.querySelectorAll('input[type=number]')
  const status = () => panel.querySelector('[role=status]').textContent
  const button = text => [...panel.querySelectorAll('button')].find(b => b.textContent === text)
  changeValue(cover, '2')
  changeValue(concealment, '1')
  changeValue(defense, '16')
  changeValue(attack, '19')
  expect(status()).toContain('Adjusted Defense 20 · Attack strikes the cover')
  expect(button('Roll concealment')).toBeUndefined()
  changeValue(attack, '20')
  expect(status()).toContain('Check concealment')
  click([...panel.querySelectorAll('label')].find(l => l.textContent.includes('Melee attack')).querySelector('input'))
  const before = loadCharacter(localStorage)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.095)
  try {
    click(button('Roll concealment'))
    expect(status()).toContain('10 · Concealment miss')
    click(button('Reroll with Blind-Fight'))
    expect(button('Reroll with Blind-Fight')).toBeUndefined()
    expect(loadCharacter(localStorage)).toEqual(before)
  } finally { random.mockRestore() }
  changeValue(concealment, '0')
  expect(status()).toContain('Target hit')
  changeValue(concealment, '5')
  const guessed = () => [...panel.querySelectorAll('label')].find(l => l.textContent.includes('Guessed location')).querySelector('input')
  click(guessed())
  expect(status()).toContain('Check concealment')
  changeValue(defense, '15')
  expect(guessed().checked).toBe(false)
  click(guessed())
  changeValue(panel.querySelectorAll('select')[2], 'hit')
  expect(guessed().checked).toBe(false)
  changeValue(cover, '4')
  expect(panel.textContent).toContain('Reflex +4')
  expect(panel.textContent).toContain('Half damage on a failed Reflex save, none on success')
  changeValue(cover, '5')
  expect(status()).toContain('blocks direct attacks')
})
