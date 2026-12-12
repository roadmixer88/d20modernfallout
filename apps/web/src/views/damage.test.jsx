// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { inventoryProfiles } from '../../../../packages/compendium/inventory-profiles.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { activeTemporaryPools, applyDamage, damageReduction, radiationDamage, setRadiationDamage,
  spendTemporaryHp, temporaryHitPoints } from '../../../../packages/rules/damage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from '../pages/character-sheet.jsx'
import { changeValue, click, render } from '../test-dom.js'
import { Combat } from './combat.jsx'

const catalog = inventoryProfiles()

test('Gear doses reduce damage in Combat and persist the remaining HP to Overview', async () => {
  const equipment = listCampaignEquipment()
  const key = 'd20-modern-fallout-rowan-v1'
  const inventory = ['Med-X', 'Voodoo Plus'].map(name => {
    const { id, stockUnit } = equipment.find(item => item.name === name)
    return { name, id: 'row-' + id, catalogId: id, stockUnit, quantity: 1 }
  })
  localStorage.setItem(key, JSON.stringify({ hp: 18, inventory }))
  const sheet = render(<CharacterSheet loadCatalog={async () => equipment} />)
  const go = section => act(async () => changeValue(sheet.querySelector('#section'), section))
  await go('gear')
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.99)
  try {
    for (const { name } of inventory) click(sheet.querySelector('[aria-label="Use ' + name + '"]'))
  } finally {
    random.mockRestore()
  }
  await go('combat')
  const damage = sheet.querySelector('[name="damage"]')
  changeValue(damage, '21')
  click(damage.form.querySelector('button'))
  expect(sheet.textContent).toContain('3 prevented · 16 temporary HP used · 2 HP lost')
  const saved = JSON.parse(localStorage.getItem(key))
  expect(saved.hp).toBe(16)
  expect(saved.conditions.find(c => c.name === 'Voodoo Plus').temporaryHp).toBe(0)
  await go('overview')
  const hp = [...sheet.querySelectorAll('.overview-row-summary')].find(row => row.textContent.includes('Current HP'))
  expect(hp.querySelector('strong').textContent).toBe('16')
})

function dose(name) {
  const { id, activeEffects, families } = catalog.find(item => item.name === name)
  return { id, name, sourceId: id, kind: 'consumable', effects: activeEffects, families }
}

test('selects the highest applicable reduction once, never converting excess reduction into healing', () => {
  const armor = { name: 'Tesla Armor', dr: 3 }
  const character = { hp: 12, conditions: [dose('Med-X')] }
  expect(damageReduction(character, null, true)).toBe(3)
  expect(damageReduction(character, armor, false)).toBe(0)
  expect(damageReduction(character, armor, 'energy')).toBe(10)
  character.conditions.push(dose('Psycho'))
  expect(damageReduction(character, armor, true)).toBe(5)
  expect(applyDamage(character, armor, 3, true).hp).toBe(12)
  expect(applyDamage(character, armor, 9, true).hp).toBe(8)
  expect(applyDamage(character, { dr: 10 }, 9, false).hp).toBe(8)
  expect(applyDamage(character, { dr: 10 }, 9, true).hp).toBe(12)
})

test('Voodoo variants absorb once, preserving independent clocks and unrelated temporary HP', () => {
  const standard = { ...dose('Voodoo'), temporaryHp: 4 }
  const plus = { ...dose('Voodoo Plus'), temporaryHp: 8 }
  const other = { ...dose('Psychobuff'), temporaryHp: 2 }
  const character = { hp: 12, conditions: [standard, plus, other] }
  expect(activeTemporaryPools(character)).toEqual([plus, other])
  expect(temporaryHitPoints(character)).toBe(10)
  const partial = applyDamage(character, null, 3, false)
  expect(partial.hp).toBe(12)
  expect(partial.conditions.map(x => x.temporaryHp)).toEqual([1, 5, 2])
  expect(spendTemporaryHp(character.conditions, plus.id, 3)).toEqual(partial.conditions)
  expect(temporaryHitPoints({ conditions: partial.conditions.filter(x => x.id !== plus.id) })).toBe(3)
  const depleted = applyDamage(partial, null, 20, false)
  expect(depleted.hp).toBe(-1)
  expect(depleted.conditions.map(x => x.temporaryHp)).toEqual([0, 0, 0])
  expect(temporaryHitPoints(character)).toBe(10)
})

test('Combat applies mitigation before temporary HP, and tracks radiation separately from other effects', () => {
  const onDamageChange = vi.fn()
  const conditions = [dose('Med-X'), { ...dose('Voodoo'), temporaryHp: 2 }]
  const character = { ...sampleCharacter, conditions, inventory: [] }
  const sheet = render(<Combat character={character} onDamageChange={onDamageChange} />)
  const damage = sheet.querySelector('[name="damage"]')
  changeValue(damage, '8')
  click(damage.form.querySelector('button'))
  expect(onDamageChange).toHaveBeenCalledWith([conditions[0], { ...conditions[1], temporaryHp: 0 }], 15)
  expect(sheet.textContent).toContain('3 prevented · 2 temporary HP used · 3 HP lost')
  changeValue(sheet.querySelector('[name="damageType"]'), 'internal')
  changeValue(damage, '8')
  click(damage.form.querySelector('button'))
  expect(onDamageChange).toHaveBeenLastCalledWith(expect.any(Array), 12)
  const radiation = sheet.querySelector('[name="radiationDamage"]')
  changeValue(radiation, '2')
  click(radiation.form.querySelector('button'))
  const [updated, hp] = onDamageChange.mock.calls.at(-1)
  expect(hp).toBe(character.hp)
  expect(getAbilityCheck({ ...character, conditions: updated }, 'CON').effectiveScore).toBe(10)
  const revised = setRadiationDamage({ conditions: updated }, 1)
  expect(radiationDamage({ conditions: revised })).toBe(1)
  expect(setRadiationDamage({ conditions: revised }, 0)).toEqual(conditions)
})
