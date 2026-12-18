// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { historicalReload } from '../../../packages/rules/quick-reload.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'

const trained = { feats: [{ name: 'Quick Reload' }] }

test('Historical Quick Reload applies to named weapons only (Past p. 19)', () => {
  for (const name of ['Wheel lock', 'Snaplock', 'Matchlock', 'Blunderbuss',
    'Wheel lock horse pistol', 'Wheel lock belt pistol', 'Wheel lock musket', 'Wheel lock carbine',
    'Snaplock pistol', 'Snaplock musket', 'Matchlock arquebus', 'Matchlock musket', 'Matchlock caliver',
    'Blunderbuss pistol', 'Blunderbuss musket']) {
    expect(historicalReload({}, { name })).toBe('two full-round actions')
    expect(historicalReload(trained, { name })).toBe('one full-round action with Quick Reload (normally two full-round actions)')
  }
  expect(historicalReload({}, { name: 'Heavy crossbow' })).toBe('full-round action')
  expect(historicalReload({}, { name: 'Crossbow' })).toBe('move action')
  for (const weapon of [{ name: 'Crossbow bolt' }, { name: 'Blunderbuss shot and powder' },
    { name: 'Flintlock pistol' }, { name: 'Crossbow', stockType: 'ammunition' }, { name: 'Crossbow', kind: 'melee' }]) {
    expect(historicalReload(trained, weapon)).toBeUndefined()
  }
})

test('Historical Quick Reload shows ordinary costs without the feat in Gear (Past p. 19)', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'novice', feats: [],
    inventory: [{ id: 'musket', name: 'Matchlock musket', quantity: 1 }] })
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const musket = root.querySelector('#gear-row-musket')
  click(musket.querySelector('summary'))
  expect(musket.textContent).toContain('Reload · two full-round actions')
  expect(musket.textContent).not.toContain('with Quick Reload')
})

test('Historical Quick Reload in Gear and Combat preserves manual loads across reload (Past p. 19)', () => {
  const customEquipment = { name: 'Heavy crossbow', stockUnit: 'weapon', kind: 'firearm',
    damage: '1d12', magazineCapacity: 1, weightLb: 8 }
  saveCharacter(localStorage, { ...sampleCharacter, ...trained, created: true, id: 'bowman',
    inventory: [{ id: 'bow', name: 'Crossbow', quantity: 1 },
      { id: 'heavy', name: customEquipment.name, customEquipment, loaded: 0, quantity: 1 }] })
  const root = render(<CharacterSheet key="gear" />)
  changeValue(root.querySelector('#section'), 'gear')
  const bow = root.querySelector('#gear-row-bow')
  click(bow.querySelector('summary'))
  expect(bow.textContent).toContain('free action with Quick Reload (normally move action)')
  const heavy = root.querySelector('#gear-row-heavy')
  click(heavy.querySelector('summary'))
  expect(heavy.textContent).toContain('move action with Quick Reload (normally full-round action)')
  changeValue(heavy.querySelector('[name=loaded]'), '1')
  click(heavy.querySelector('button[type=submit]'))
  click(root.querySelector('[aria-label="Equip Heavy crossbow"]'))
  render(<CharacterSheet key="reload" />)
  changeValue(root.querySelector('#section'), 'combat')
  const summary = [...root.querySelectorAll('summary')].find(s => s.textContent.includes('Heavy crossbow'))
  click(summary)
  expect(summary.parentElement.textContent).toContain('move action with Quick Reload (normally full-round action)')
  expect(loadCharacter(localStorage).inventory.map(item => item.loaded)).toEqual([undefined, 1])
})
