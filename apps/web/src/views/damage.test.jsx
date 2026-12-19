// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { inventoryProfiles } from '../../../../packages/compendium/inventory-profiles.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { activeTemporaryPools, applyDamage, damageReduction, massiveDamageSave, massiveDamageThreshold,
  radiationDamage, reflexDamage, saveSucceeded, setRadiationDamage,
  spendTemporaryHp, temporaryHitPoints } from '../../../../packages/rules/damage.js'
import { sampleCharacter } from '../sample.js'
import { loadCharacter, saveCharacter } from '../character-storage.js'
import { CharacterSheet } from '../pages/test-sheet.jsx'
import { changeValue, click, render } from '../test-dom.js'
import { Combat } from './combat.jsx'

const catalog = inventoryProfiles()

test('Reflex for half resolves the best qualifying protection only (Core pp. 24, 172, Fallout p. 18, Future p. 26)', () => {
  const hero = { talents: [{ name: 'Evasion' }], feats: [{ name: 'Hit the Deck' }] }
  const medium = { category: 'medium' }
  expect(reflexDamage(hero, null, 19, true, true).damage).toBe(0)
  expect(reflexDamage(hero, { category: 'light' }, 19, false, true).damage).toBe(19)
  expect(reflexDamage(hero, medium, 19, true, true).damage).toBe(4)
  expect(reflexDamage(hero, medium, 19, true, false).damage).toBe(9)
  const infiltrator = { classes: [{ name: 'Infiltrator', levels: 4 }] }
  expect(reflexDamage(infiltrator, null, 19, false, true).damage).toBe(9)
  expect(reflexDamage(infiltrator, medium, 19, false, true).damage).toBe(19)
  const explorer = { classes: [{ name: 'Ruins Explorer', levels: 8 }] }
  expect(reflexDamage(explorer, medium, 19, true, true).damage).toBe(0)
  expect(reflexDamage(explorer, medium, 19, false, true).damage).toBe(19)
  explorer.specialAbilities = [{ id: 'future.rule.explorer-evasion', option: 'Improved Evasion' }]
  expect(reflexDamage(explorer, medium, 19, false, true).damage).toBe(9)
})

test('current Constitution, repeated feats, final Tough SOB tier and Daredevil stack, Glowing One is immune (Core pp. 85, 142, 174, Fallout pp. 21, 31)', () => {
  const hero = { ...sampleCharacter, conditions: setRadiationDamage(sampleCharacter, 2),
    feats: [{ name: 'Improved Damage Threshold', details: [['Source', 'First, Second']] }],
    talents: [1, 2, 3].map(n => ({ name: 'Tough SOB ' + n })), classes: [{ name: 'Daredevil', levels: 10 }] }
  expect(massiveDamageThreshold(hero).threshold).toBe(25)
  expect(massiveDamageSave(hero, 24, 3)).toBe(false)
  expect(massiveDamageSave(hero, 25, 3)).toBe(true)
  expect(massiveDamageSave(hero, 26, 3)).toBe(true)
  expect(massiveDamageSave(hero, 26, 0)).toBe(false)
  expect(massiveDamageSave({ ...hero, classes: [{ name: 'Glowing One', levels: 10 }] }, 26, 3)).toBe(false)
  expect(saveSucceeded({ roll: { dice: [1] }, result: 25 }, 15)).toBe(false)
  expect(saveSucceeded({ roll: { dice: [20] }, result: 10 }, 15)).toBe(true)
})

test.each([false, true])('Combat resolves Reflex and massive damage with Total Defense active = %s (Core pp. 133, 138, 142)', async defending => {
  const key = 'd20-modern-fallout-rowan-v1'
  localStorage.setItem(key, JSON.stringify({ hp: 18, inventory: [] }))
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  await act(async () => changeValue(sheet.querySelector('#section'), 'combat'))
  const field = name => sheet.querySelector('[name="' + name + '"]')
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    if (defending) click([...sheet.querySelectorAll('button')].find(b => b.textContent.includes('Total Defense')))
    const incoming = field('damage').closest('details')
    expect(incoming.open).toBe(false)
    click(incoming.querySelector('summary'))
    changeValue(field('damage'), '27')
    changeValue(field('damageSave'), 'area')
    changeValue(field('reflexDC'), '35')
    random.mockReturnValueOnce(0.99)
    click(button('Roll Reflex'))
    expect(incoming.querySelector('summary').textContent).toContain('Finish hit')
    expect(sheet.textContent).toContain('Reflex for half · 13 before DR')
    expect(JSON.parse(localStorage.getItem(key)).hp).toBe(18)
    click(button('Take damage'))
    expect(JSON.parse(localStorage.getItem(key)).hp).toBe(5)
    click(incoming.querySelector('summary'))
    expect(button('Roll Fortitude').closest('details')).toBeNull()
    click(button('Roll Fortitude'))
    expect(sheet.textContent).toContain('Fortitude 5 vs DC 15 · Failure')
    if (defending) expect(sheet.textContent).toContain('Only movement is allowed')
    click(button('Apply Fortitude result'))
    expect(JSON.parse(localStorage.getItem(key)).hp).toBe(-1)
    expect(sheet.textContent).toContain('An unconscious character cannot act')
    expect(JSON.parse(localStorage.getItem(key)).conditions?.some(c => c.sourceId === 'core.total-defense')).toBeFalsy()
    expect(button('Roll Fortitude')).toBeUndefined()
  } finally {
    random.mockRestore()
  }
})

test('Reflex uses the adjusted result and locks it after Evasion prevents damage (Core pp. 24, 37)', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'fast', inventory: [],
    talents: [{ name: 'Evasion' }], classes: [{ name: 'Fast', levels: 3 }] })
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  await act(async () => changeValue(sheet.querySelector('#section'), 'combat'))
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
  try {
    changeValue(sheet.querySelector('[name="damage"]'), '23')
    changeValue(sheet.querySelector('[name="damageSave"]'), 'other')
    changeValue(sheet.querySelector('[name="reflexDC"]'), '15')
    click(button('Roll Reflex'))
    expect(sheet.textContent).toContain('Full damage · 23 before DR')
    click(button('Spend 1 AP'))
    expect(sheet.textContent).toContain('Evasion · 0 before DR')
    click(button('Take damage'))
    expect(loadCharacter(localStorage)).toMatchObject({ hp: 18, actionPoints: 3 })
    expect(button('Spend 1 AP')).toBeUndefined()
  } finally {
    random.mockRestore()
  }
})

test('Delay Damage spends protection at once, survives reload, then applies only the HP debt once (Core p. 174)', async () => {
  const actor = () => loadCharacter(localStorage)
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'daredevil', inventory: [], initiativeCount: 15,
    classes: [{ name: 'Daredevil', levels: 7 }], conditions: [dose('Med-X'), { ...dose('Voodoo'), temporaryHp: 4 }] })
  const show = async key => {
    const sheet = render(<CharacterSheet key={key} loadCatalog={async () => []} />)
    await act(async () => changeValue(sheet.querySelector('#section'), 'combat'))
    return sheet
  }
  let sheet = await show(1)
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  const delay = () => sheet.querySelector('button[value="delay"]')
  changeValue(sheet.querySelector('[name="damage"]'), '15')
  click(delay())
  expect(delay()).toBeNull()
  expect(actor().hp).toBe(18)
  expect(temporaryHitPoints(actor())).toBe(0)
  click(button('End combat'))
  saveCharacter(localStorage, { ...actor(), conditions: [...actor().conditions, { ...dose('Psychobuff'), temporaryHp: 6 }] })
  sheet = await show(2)
  for (let round = 1; round < 7; round++) click(button('Next round'))
  expect(actor().hp).toBe(18)
  click(button('Next round'))
  expect(actor().hp).toBe(10)
  expect(temporaryHitPoints(actor())).toBe(6)
  expect(delay()).toBeNull()
  expect(button('Roll Fortitude')).toBeTruthy()
  click(button('Resolve manually'))
  click(button('New day'))
  expect(delay()).toBeTruthy()
  expect(actor().hp).toBe(10)
})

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
  click(damage.closest('details').querySelector('summary'))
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
  const radiationPanel = radiation.closest('details')
  expect(radiationPanel.open).toBe(false)
  click(radiationPanel.querySelector('summary'))
  changeValue(radiation, '2')
  click(radiation.form.querySelector('button'))
  const [updated, hp] = onDamageChange.mock.calls.at(-1)
  click(radiationPanel.querySelector('summary'))
  render(<Combat character={{ ...character, conditions: updated }} onDamageChange={onDamageChange} />)
  expect(radiationPanel.querySelector('summary').textContent).toContain('2 CON damage')
  expect(hp).toBe(character.hp)
  expect(getAbilityCheck({ ...character, conditions: updated }, 'CON').effectiveScore).toBe(10)
  const revised = setRadiationDamage({ conditions: updated }, 1)
  expect(radiationDamage({ conditions: revised })).toBe(1)
  expect(setRadiationDamage({ conditions: revised }, 0)).toEqual(conditions)
})
