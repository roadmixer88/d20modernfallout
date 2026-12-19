// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { loadCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'

const sheet = () => render(<CharacterSheet loadCatalog={async () => []} />)
const actor = { ...sampleCharacter, id: 'hero', created: true, actionPoints: 2 }
const button = (root, name) => [...root.querySelectorAll('button')].find(b => b.textContent === name)
const roll = root => click(root.querySelector('[aria-label="Roll Dexterity"]'))
const attackField = (root, name) => [...root.querySelectorAll('.attack-options label')]
  .find(label => label.textContent.startsWith(name) && !label.closest('.unarmed-strike'))

test('Hypersensitivity allows one Blind-Fight reroll on the custom percentile roll', () => {
  saveCharacter(localStorage, { ...actor, feats: [], mutations: [{ name: 'Hypersensitivity' }] })
  const root = sheet()
  const history = root.querySelector('.roll-history')
  changeValue(history.querySelector('input'), '1d100')
  click(history.querySelector('[type="submit"]'))
  click(button(history, 'Blind-Fight'))
  expect(button(history, 'Blind-Fight')).toBeUndefined()
  expect(history.querySelector('.roll-entry').textContent).toContain('Blind-Fight')
})

// Core PDF pp. 37, 131–132, Fallout p. 15. Always test the retained die for exceptions.
test.each([
  [10, 15, false, 'Miss', 'Hit'],
  [1, 6, false, 'Miss', 'Miss'],
  [2, 7, true, 'Miss', 'Miss'],
  [20, 99, false, 'Threat', 'Threat'],
])('an AP updates unarmed resolution on natural %i against Defense %i', (die, defense, jinxed, before, after) => {
  saveCharacter(localStorage, { ...actor, specialAbilities: jinxed ? [{ name: 'Jinxed' }] : [] })
  const root = sheet()
  const strike = root.querySelector('.unarmed-strike')
  changeValue(strike.querySelector('input[type=number]'), String(defense))
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce((die - .5) / 20).mockReturnValue(.99)
  try {
    click(strike.querySelector('[aria-label="Roll Unarmed attack"]'))
    expect(strike.querySelector('[role=status]').textContent).toContain(before)
    click(button(root, 'Spend 1 AP'))
    expect(root.querySelector('.roll-result strong').textContent).toBe(String(die + 4 + 6))
    expect(strike.querySelector('[role=status]').textContent).toContain(after)
  } finally { random.mockRestore() }
})

test.each([false, true])('AP updates only the unarmed result after editing another target (prior weapon roll %s)', prior => {
  saveCharacter(localStorage, actor)
  const root = sheet()
  changeValue(root.querySelector('#section'), 'combat')
  if (prior) click(root.querySelector('[aria-label="Roll Club attack"]'))
  const strike = root.querySelector('.unarmed-strike')
  changeValue(strike.querySelector('input[type=number]'), '15')
  const target = attackField(root, 'Target Defense')
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.46).mockReturnValue(.99)
  try {
    click(strike.querySelector('[aria-label="Roll Unarmed attack"]'))
    changeValue(target.querySelector('input'), '22')
    click(button(root, 'Spend 1 AP'))
    expect(strike.querySelector('[role=status]').textContent).toContain('Hit')
    expect(target.querySelector('input').value).toBe('22')
  } finally { random.mockRestore() }
})

test('modifying attack history does not restore a cleared target', () => {
  saveCharacter(localStorage, actor)
  const root = sheet()
  const strike = root.querySelector('.unarmed-strike')
  const defense = strike.querySelector('input[type=number]')
  changeValue(defense, '15')
  click(strike.querySelector('[aria-label="Roll Unarmed attack"]'))
  changeValue(defense, '25')
  click(button(root, 'Spend 1 AP'))
  expect(defense.value).toBe('25')
  expect(strike.querySelector('[role=status]')).toBeNull()
})

test('Action Trust can confirm a Club critical without another confirmation roll (Future p. 27)', () => {
  saveCharacter(localStorage, { ...actor, id: 'officer', name: 'Sky', classes: [{ name: 'Field Officer', levels: 10 }] })
  saveCharacter(localStorage, actor)
  const root = sheet()
  changeValue(root.querySelector('#section'), 'combat')
  const target = attackField(root, 'Target Defense')
  changeValue(target.querySelector('input'), '15')
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.99).mockReturnValueOnce(.46).mockReturnValue(0)
  try {
    click(root.querySelector('[aria-label="Roll Club attack"]'))
    click(button(root, 'Confirm Club'))
    expect(root.textContent).toContain('Not confirmed')
    click(button(root, 'Action Trust · Sky'))
    expect(root.textContent).toContain('Confirmed · critical on hit')
    expect(root.querySelector('.roll-result strong').textContent).toBe('16')
    expect(random).toHaveBeenCalledTimes(4)
  } finally { random.mockRestore() }
})

test('turn choices follow the active sheet while roll history stays with each character', () => {
  saveCharacter(localStorage, { ...actor, id: 'other' })
  saveCharacter(localStorage, actor)
  const root = sheet()
  const speed = () => attackField(root, 'Vehicle speed').querySelector('select')
  const hero = root.querySelector('.creation-entry select')
  const labels = () => [...root.querySelectorAll('.roll-entry .roll-label')].map(node => node.textContent)
  roll(root)
  click(button(root, 'Combat'))
  changeValue(speed(), 'Street')
  click(button(root, 'Overview'))
  expect(root.querySelector('.quick-modifiers').textContent).toContain('Street')
  click(button(root, 'Combat'))
  expect(speed().value).toBe('Street')
  changeValue(hero, 'other')
  click(button(root, 'Combat'))
  expect(speed().value).toBe('')
  expect(labels()).toEqual([])
  click(button(root, 'Overview'))
  click(root.querySelector('[aria-label="Roll Strength"]'))
  click(button(root, 'Combat'))
  changeValue(speed(), 'Highway')
  click(button(root, 'Next round'))
  expect(speed().value).toBe('')
  changeValue(hero, 'hero')
  click(button(root, 'Combat'))
  expect(speed().value).toBe('')
  expect(labels()).toEqual(['Dexterity'])
  changeValue(hero, 'other')
  expect(labels()).toEqual(['Strength'])
  render(<CharacterSheet key="reload" />)
  expect(labels()).toEqual([])
})

test('a failed cross-character save keeps both participants in the session without changing stored data', () => {
  saveCharacter(localStorage, { ...actor, id: 'officer', name: 'Sky', classes: [{ name: 'Field Officer', levels: 10 }] })
  saveCharacter(localStorage, actor)
  const storage = {
    getItem: key => localStorage.getItem(key),
    setItem: vi.fn(() => { throw new Error('Quota exceeded') }),
  }
  const root = render(<CharacterSheet storage={storage} />)
  const hero = root.querySelector('.creation-entry select')
  const points = () => root.querySelector('#edit-actionPoints').value
  roll(root)
  click(button(root, 'Action Trust · Sky'))
  expect(storage.setItem).toHaveBeenCalledOnce()
  expect(root.querySelector('.roll-actions').textContent).toMatch(/session/i)
  changeValue(hero, 'officer')
  expect(points()).toBe('1')
  changeValue(hero, 'hero')
  expect(points()).toBe('2')
  expect(button(root, 'Action Trust · Sky').disabled).toBe(true)
  expect(savedCharacters(localStorage).map(row => row.actionPoints)).toEqual([2, 2])
})

test('Action Trust spends from the saved officer, while normal AP are spent and reset on the active hero', () => {
  saveCharacter(localStorage, { ...actor, id: 'officer', name: 'Sky', classes: [{ name: 'Field Officer', levels: 10 }] })
  saveCharacter(localStorage, actor)
  const root = sheet()
  roll(root)
  click(button(root, 'Action Trust · Sky'))
  expect(loadCharacter(localStorage)).toMatchObject({ id: 'hero', actionPoints: 2 })
  expect(savedCharacters(localStorage).find(row => row.id === 'officer').actionPoints).toBe(1)
  expect(button(root, 'Action Trust · Sky').disabled).toBe(true)
  click(button(root, 'Spend 1 AP'))
  expect(loadCharacter(localStorage).actionPoints).toBe(1)
  expect(button(root, 'Spend 1 AP').disabled).toBe(true)
  click(button(root, 'Next round'))
  expect(button(root, 'Spend 1 AP')).toBeUndefined()
  roll(root)
  expect(button(root, 'Spend 1 AP').disabled).toBe(false)
  expect(button(root, 'Action Trust · Sky').disabled).toBe(true)
  changeValue([...root.querySelectorAll('select')].find(s => s.value === 'hero'), 'officer')
  click(button(root, 'Next round'))
  changeValue([...root.querySelectorAll('select')].find(s => s.value === 'officer'), 'hero')
  expect(button(root, 'Action Trust · Sky').disabled).toBe(false)
})

test('Action Trust transfers persist and advancing the officer cannot reopen the same roll', () => {
  saveCharacter(localStorage, { ...actor, id: 'officer', name: 'Sky', classes: [{ name: 'Field Officer', levels: 10 }] })
  saveCharacter(localStorage, actor)
  const root = sheet()
  click([...root.querySelectorAll('summary')].find(node => node.textContent.includes('Transfer action points')))
  changeValue([...root.querySelectorAll('select')].find(node => node.textContent.includes('Choose an officer')), 'officer')
  click(button(root, 'Transfer AP'))
  expect(loadCharacter(localStorage).actionPoints).toBe(1)
  expect(savedCharacters(localStorage)[0].actionPoints).toBe(3)
  roll(root)
  click(button(root, 'Action Trust · Sky'))
  changeValue([...root.querySelectorAll('select')].find(s => s.value === 'hero'), 'officer')
  click(button(root, 'Next round'))
  changeValue([...root.querySelectorAll('select')].find(s => s.value === 'officer'), 'hero')
  expect(button(root, 'Action Trust · Sky').disabled).toBe(true)
  roll(root)
  expect(button(root, 'Action Trust · Sky').disabled).toBe(false)
})

test('A failed medical miracle cannot be dismissed after a day or reload', () => {
  saveCharacter(localStorage, { ...actor, abilityUses: { 'day:test': 1 },
    conditions: [{ id: 'failed', name: 'Medical miracle failed', kind: 'failed-miracle', effects: [] }] })
  const root = sheet()
  click(button(root, 'New day'))
  render(<CharacterSheet key="reload" loadCatalog={async () => []} />)
  expect(root.textContent).toContain('Medical miracle failed')
  expect(root.querySelector('[aria-label="Dismiss Medical miracle failed"]')).toBeNull()
})

test('Cheat Fate replaces only the latest roll, keeps its lower result and refreshes on a new day', () => {
  saveCharacter(localStorage, { ...actor, classes: [{ name: 'Swindler', levels: 1 }] })
  const root = sheet()
  const random = vi.spyOn(Math, 'random').mockReturnValue(.95)
  try {
    roll(root)
    roll(root)
    random.mockReturnValue(0)
    click(button(root, 'Cheat Fate'))
    const results = () => [...root.querySelectorAll('.roll-entry .roll-result strong')].map(node => node.textContent)
    expect(results()).toEqual(['3', '22'])
    expect(button(root, 'Cheat Fate').disabled).toBe(true)
    click(button(root, 'New day'))
    expect(button(root, 'Cheat Fate')).toBeUndefined()
    roll(root)
    expect(button(root, 'Cheat Fate').disabled).toBe(false)
  } finally { random.mockRestore() }
})
