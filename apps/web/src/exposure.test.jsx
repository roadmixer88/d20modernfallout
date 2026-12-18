// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { click, changeValue, render } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'

function preview() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'campaign')
  const panel = root.querySelector('.exposure')
  click(panel.querySelector('summary'))
  return {
    choose: mode => changeValue(panel.querySelector('select'), mode),
    press: text => click([...panel.querySelectorAll('button')].find(b => b.textContent === text)),
    status: () => panel.querySelector('[role=status]').textContent,
  }
}

test('Exposure review · consecutive smoke pairs and reset on success or exit', () => {
  const { status, press } = preview()
  for (let i = 1; i <= 4; i++) {
    press('Check failed')
    expect(status().includes('1d6')).toBe(i % 2 === 0)
  }
  press('Check succeeded')
  expect(status()).not.toContain('Choking')
  expect(status()).toContain('DC 15')
  press('Check failed')
  expect(status()).not.toContain('1d6')
  press('Leave smoke')
  expect(status()).toContain('Round 1 · Constitution DC 10')
  expect(status()).not.toContain('Choking')
})

test('Exposure review · ordinary breath allowance, vacuum pressure and independent timing', () => {
  const { choose, press, status } = preview()
  choose('breath')
  expect(status()).toContain('12 breath rounds')
  for (let n = 0; n < 12; n++) press('Advance one round')
  expect(status()).toContain('Round 13 · Constitution DC 10')
  press('Check succeeded')
  choose('vacuum')
  expect(status()).toContain('Round 1 · Constitution DC 15')
  press('Check succeeded')
  expect(status()).not.toContain('DC 20')
  press('Check succeeded')
  expect(status()).toContain('DC 20')
  expect(status()).toContain('Round 3 · Constitution DC 17')
  press('Release breath')
  expect(status()).toContain('Suffocation begins')
  for (const effect of ['at 0 HP', 'at −1 HP', 'Death']) {
    press('Advance one round')
    expect(status()).toContain(effect)
  }
  choose('breath')
  expect(status()).toContain('Round 14 · Constitution DC 11')
  press('Check failed')
  expect(status()).toContain('Suffocation begins')
  expect(loadCharacter(localStorage).hp).toBe(18)
})

test('Exposure review · breathable abnormal air uses hourly saves and one hour of normal air clears fatigue', () => {
  const { choose, press, status } = preview()
  choose('air')
  press('Check failed')
  press('Check failed')
  press('Check succeeded')
  expect(status()).toContain('Hour 4 · Fortitude DC 15')
  expect(status()).toContain('Fatigued')
  expect(status()).not.toContain('Exhausted')
  press('One hour in normal air')
  expect(status()).not.toContain('Fatigued')
  expect(status()).toContain('Hour 1')
})

test('Exposure review · Endurance applies to holding breath, excluding pressure and smoke', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'diver', feats: [{ name: 'Endurance' }] })
  const { choose, press, status } = preview()
  expect(status()).not.toContain('Endurance')
  choose('vacuum')
  expect(status()).toContain('Endurance +4 on the breath check only')
  press('Check succeeded')
  press('Check succeeded')
  press('Release breath')
  expect(status()).toContain('DC 20')
  expect(status()).not.toContain('Endurance')
})
