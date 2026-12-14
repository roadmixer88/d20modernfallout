// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { loadCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './character-sheet.jsx'

const sheet = () => render(<CharacterSheet loadCatalog={async () => []} />)
const actor = { ...sampleCharacter, id: 'hero', created: true, actionPoints: 2 }
const button = (root, name) => [...root.querySelectorAll('button')].find(b => b.textContent === name)
const roll = root => click(root.querySelector('[aria-label="Roll Dexterity"]'))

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
