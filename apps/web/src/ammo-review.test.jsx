// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { refreshCatalogGear } from './character-inventory.js'
import { changeValue, click, render } from './test-dom.js'
import { settingProfiles } from '../../../packages/compendium/setting-profiles.js'
import { reloadGuidance } from '../../../packages/rules/quick-reload.js'

const catalog = settingProfiles([])
const loadCatalog = async () => catalog
const sheet = key => render(<CharacterSheet key={key} loadCatalog={loadCatalog} />)
const go = (root, page) => act(async () => changeValue(root.querySelector('#section'), page))
const read = () => loadCharacter(localStorage).inventory

function save(name, feats) {
  const weapon = catalog.find(row => row.name === name)
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'rifle', feats, attacks: [], armor: [],
    equipped: { weaponIds: ['rifle'] }, inventory: [
      { id: 'rifle', catalogId: weapon.id, stockUnit: weapon.stockUnit, name, quantity: 1, capacity: weapon.magazineCapacity, ammunition: weapon.ammunition, loaded: weapon.magazineCapacity },
      ...['SEC', 'MFC'].map(stockType => ({ id: stockType, name: stockType, stockType, quantity: 2 })),
    ] })
}

test('Ammo review · expanded Wattz range and separate MFC and SEC stocks (Fallout 55, 59, 65)', async () => {
  const name = 'Wattz 2000 Expanded Capacity'
  save(name, [{ name: 'Far Shot' }])
  const root = sheet(1)
  await go(root, 'gear')
  expect(root.querySelector('#gear-row-rifle').textContent).toContain('24/24 MFC')
  await go(root, 'combat')
  const distance = [...root.querySelectorAll('.attack-options label')].find(row => row.textContent.includes('Distance (ft)')).querySelector('input')
  const attack = () => root.querySelector('[aria-label="Roll ' + name + ' attack"]')
  changeValue(distance, '1501')
  expect(attack()).toBeNull()
  expect(read()[0].loaded).toBe(24)
  changeValue(distance, '150')
  click(attack())
  expect(root.querySelector('.roll-entry').textContent).toContain('Range penalty−2')
  await act(async () => { sheet(2) })
  await go(root, 'gear')
  expect(root.querySelector('#gear-row-rifle').textContent).toContain('23/24 MFC')
  expect(read().slice(1).map(row => [row.stockType, row.quantity])).toEqual([['SEC', 2], ['MFC', 2]])
})

test('Ammo review · legacy expanded Wattz keeps unknown and partial loads (Fallout 65)', async () => {
  const name = 'Wattz 2000 Expanded Capacity'
  const profile = catalog.find(row => row.name === name)
  const old = { id: 'old', catalogId: profile.id, stockUnit: 'item', name, quantity: 1, capacity: 24, ammunition: 'MFC' }
  const inventory = [old, { ...old, id: 'partial', loaded: 8, note: 'Backup' }]
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'legacy', attacks: [], equipped: {}, inventory })
  const root = sheet(1)
  await go(root, 'gear')
  expect(read()).toMatchObject(inventory.map(item => ({ ...item, stockUnit: 'weapon' })))
  expect(read()[0]).not.toHaveProperty('loaded')
  click(root.querySelectorAll('[aria-label="Equip ' + name + '"]')[1])
  await go(root, 'combat')
  click(root.querySelector('[aria-label="Roll ' + name + ' attack"]'))
  expect(read()[1].loaded).toBe(7)
  expect(read()[0]).not.toHaveProperty('loaded')

  const untouched = { inventory: [{ quantity: 2 }, { stockType: 'MFC' }, { customEquipment: {} },
    { ammunition: 'SEC' }, { capacity: 12 }, { catalogId: 'other' }].map(fields => ({ ...old, ...fields })) }
  expect(refreshCatalogGear(untouched, new Map([[profile.id, profile]]))).toBe(untouched)
})

test.each([true, false])('Ammo review · feed and loader costs with Quick Reload %s (Core 87, 136)', async quick => {
  const feats = quick ? [{ name: 'Quick Reload' }] : []
  const ready = quick ? 'free action' : 'move action'
  const loose = quick ? 'move action' : 'full-round action'
  save('AK112', feats)
  const root = sheet(1)
  for (const page of ['gear', 'combat']) {
    await go(root, page)
    expect(root.textContent).toContain('Filled box magazine · ' + ready)
  }
  expect(reloadGuidance({ feats }, { magazineType: 'internal' })).toContain(loose)
  expect(reloadGuidance({ feats }, { magazineType: 'cylinder' })).toBe('Speed loader · ' + ready + '. Without a speed loader · ' + loose)
  expect(reloadGuidance({ feats }, { magazineType: 'charge' })).toBeUndefined()
})

test('Ammo review · invalid saved magazine type leaves reload timing unspecified', () => {
  expect(reloadGuidance(sampleCharacter, { magazineType: 3 })).toBeUndefined()
})
