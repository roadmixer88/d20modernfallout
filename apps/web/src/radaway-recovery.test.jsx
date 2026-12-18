// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../packages/compendium/campaign-equipment.js'
import { radiationDamage } from '../../../packages/rules/damage.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

const catalog = listCampaignEquipment()
const loadCatalog = async () => catalog
afterEach(() => vi.restoreAllMocks())

// Fallout pp. 52–53, Drugs in the Wasteland p. 2, DRUGS-01.
test.each([[10, true], [11, false]])('RadAway recovery · one dose clears only radiation damage, addiction roll %i', async (roll, addicted) => {
  const item = catalog.find(row => row.name === 'RadAway')
  const inventory = [{ id: item.id, name: item.name, catalogId: item.id, stockUnit: item.stockUnit, quantity: 2 }]
  const reminder = { id: 'follow-up', kind: 'custom', name: 'Daily save', description: 'Check again at noon', effects: [] }
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'recovery', inventory,
    mutations: ['Radiation Resistance'], conditions: [reminder] })
  const sheet = render(<CharacterSheet key="before" loadCatalog={loadCatalog} />)
  const go = section => act(async () => changeValue(sheet.querySelector('#section'), section))
  await go('combat')
  const field = sheet.querySelector('[name="radiationDamage"]')
  changeValue(field, '4')
  click(field.form.querySelector('[type="submit"]'))
  expect(radiationDamage(loadCharacter(localStorage))).toBe(4)
  await go('gear')
  vi.spyOn(Math, 'random').mockReturnValue((roll - 0.5) / 100)
  click(sheet.querySelector('[aria-label="Use RadAway"]'))
  render(<CharacterSheet key="after" loadCatalog={loadCatalog} />)
  await go('combat')
  expect(sheet.querySelector('[name="radiationDamage"]').value).toBe('0')
  const restored = loadCharacter(localStorage)
  expect(restored.inventory[0].quantity).toBe(1)
  expect(restored.mutations).toEqual(['Radiation Resistance'])
  expect(restored.conditions).toContainEqual(reminder)
  expect(restored.conditions.some(c => c.kind === 'addiction')).toBe(addicted)
  expect(restored.conditions.some(c => c.kind === 'withdrawal' || c.kind === 'radiation')).toBe(false)
})
