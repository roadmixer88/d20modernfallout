// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { render, click, changeValue } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'

function store(id, loaded) {
  saveCharacter(localStorage, { ...sampleCharacter, id, initiativeCount: 14, created: true, species: 'Human',
    inventory: [{ id: 'ak', name: 'AK112', quantity: 1, capacity: 24, loaded }],
    equipped: { weaponIds: ['ak'] }, attacks: [], feats: [{ name: 'Burst Fire' }] })
}
const rounds = () => loadCharacter(localStorage).inventory[0].loaded
function open(key) {
  const root = render(<CharacterSheet key={key} />)
  const press = name => click([...root.querySelectorAll('button')].find(b => b.textContent.startsWith(name)))
  click([...root.querySelectorAll('.tabs button')].find(b => b.textContent === 'Combat'))
  return {
    press, root,
    select: id => changeValue(root.querySelector('.creation-entry select'), id),
    mode: name => changeValue([...root.querySelectorAll('select')].find(s => s.textContent.includes('Autofire')), name),
    attack: () => root.querySelector('[aria-label="Roll AK112 attack"]'),
  }
}

// Fallout pp. 46–47. Suppression uses the full round and never spends the other hero's ammunition.
test.each([['Automatic suppression', 10, 20], ['Semiautomatic suppression', 5, 15]])(
  'Combat resources · %s persists through hero switches and reload until next round', (mode, cost, dc) => {
    store('other', 7)
    store('gunner', 12)
    const sheet = open('before')
    sheet.mode(mode)
    changeValue([...sheet.root.querySelectorAll('label')].find(l => l.textContent.includes('Distance (ft)')).querySelector('input'), '70')
    expect(sheet.root.textContent).toContain('Will DC ' + dc)
    sheet.press('Suppress ·')
    expect(rounds()).toBe(12 - cost)
    sheet.select('other')
    expect(rounds()).toBe(7)
    expect(sheet.attack()).toBeTruthy()
    sheet.select('gunner')
    expect(sheet.attack()).toBeNull()
    const next = open('reload')
    expect(next.attack()).toBeNull()
    next.press('Next round')
    expect(next.attack()).toBeTruthy()
    expect(rounds()).toBe(12 - cost)
    next.press('End combat')
    expect(rounds()).toBe(12 - cost)
  })

// Core pp. 78–82, 149. A missed attack consumes its ammunition once (CORE-65).
test('Combat resources · a missed area attack and burst leave one shot across encounters', () => {
  store('gunner', 16)
  const sheet = open('before')
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    sheet.mode('Autofire')
    click(sheet.attack())
    expect(rounds()).toBe(6)
    expect(sheet.attack()).toBeNull()
    sheet.press('Next round')
    sheet.mode('Burst Fire')
    click(sheet.attack())
    expect(rounds()).toBe(1)
    sheet.press('End combat')
    const next = open('reload')
    expect(rounds()).toBe(1)
    click(next.attack())
    expect(rounds()).toBe(0)
    expect(next.attack()).toBeNull()
  } finally { random.mockRestore() }
})
