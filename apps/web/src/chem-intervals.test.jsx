// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../packages/compendium/campaign-equipment.js'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'

afterEach(() => vi.restoreAllMocks())

// Fallout pp. 52–53 and Drugs pp. 1–2. FALLOUT-01, FALLOUT-45, DRUGS-01.
test('Chem intervals · Buffout cutoff, named deadlines and withdrawal isolation through reload', async () => {
  const catalog = listCampaignEquipment()
  const loadCatalog = async () => catalog
  const inventory = ['Buffout', 'Jet'].map(name => {
    const item = catalog.find(row => row.name === name)
    return { id: item.id, name, catalogId: item.id, stockUnit: item.stockUnit, quantity: 3 }
  })
  saveCharacter(localStorage, { ...sampleCharacter, id: 'intervals', created: true, inventory, conditions: [] })
  const sheet = render(<CharacterSheet key="first" loadCatalog={loadCatalog} />)
  const go = section => act(async () => changeValue(sheet.querySelector('#section'), section))
  const button = label => click(sheet.querySelector('[aria-label="' + label + '"]'))
  const conditions = kind => loadCharacter(localStorage).conditions.filter(c => c.kind === kind)
  await go('gear')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.205)
  button('Use Buffout')
  expect(conditions('addiction')).toHaveLength(0)
  random.mockReturnValue(.195)
  button('Use Buffout')
  button('Use Jet')
  expect(conditions('addiction').map(c => c.reuseIntervalHours)).toEqual([168, 24])
  await go('overview')
  for (const condition of conditions('addiction')) button('Start withdrawal for ' + condition.name)
  expect(conditions('withdrawal').map(c => c.durationMinutes)).toEqual([2880, 60])
  const jet = conditions('withdrawal')[1]
  await go('gear')
  random.mockReturnValue(.99)
  button('Use Buffout')
  render(<CharacterSheet key="second" loadCatalog={loadCatalog} />)
  expect(conditions('withdrawal')).toEqual([jet])
  expect(conditions('addiction')).toHaveLength(2)
  expect(loadCharacter(localStorage).inventory.map(row => row.quantity)).toEqual([0, 2])
  const starts = sheet.querySelectorAll('[aria-label^="Start withdrawal for"]')
  expect(starts).toHaveLength(1)
  expect(starts[0].getAttribute('aria-label')).toContain('Buffout')
})
