// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import * as equipment from './equipment.js'
import * as consumables from './consumables.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'

afterEach(() => vi.restoreAllMocks())

test('rolls reuse the loadout while character and catalog changes update it', async () => {
  const loadout = vi.spyOn(equipment, 'equipmentLoadout')
  const profiles = vi.spyOn(consumables, 'consumableProfiles')
  const pending = Promise.withResolvers()
  const sheet = render(<CharacterSheet loadCatalog={() => pending.promise} />)
  click(sheet.querySelector('[aria-label="Roll Dexterity"]'))
  expect(loadout).toHaveBeenCalledOnce()
  expect(profiles).toHaveBeenCalledOnce()

  const hp = sheet.querySelector('#edit-hp')
  changeValue(hp, '7')
  click(hp.form.querySelector('[type=submit]'))
  expect(loadout.mock.lastCall[0].hp).toBe(7)
  expect(profiles).toHaveBeenCalledOnce()

  changeValue(sheet.querySelector('#section'), 'gear')
  const items = [{ id: 'test', name: 'Water', stockUnit: 'consumable' }]
  await act(async () => pending.resolve(items))
  expect(loadout.mock.lastCall[1]).toBe(items)
  expect(profiles.mock.lastCall[0]).toBe(items)
})
