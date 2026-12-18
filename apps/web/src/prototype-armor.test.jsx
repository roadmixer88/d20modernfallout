// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { equipmentLoadout } from './equipment.js'
import { prepareInventoryRow } from './character-inventory.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { skillTotals } from './skill-totals.js'
import { changeValue, click, render } from './test-dom.js'

const read = () => loadCharacter(localStorage)

async function gear(name, feats = [], speed = 30) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'pilot', species: 'Human',
    inventory: [], armor: [], feats, skills: [], conditions: [],
    play: sampleCharacter.play.map(row => row[0] === 'Speed' ? ['Speed', speed + ' ft'] : row) })
  const root = render(<CharacterSheet key="gear" />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const view = root.querySelector('details.prototype-armor')
  click(view.querySelector('summary'))
  changeValue(view.querySelector('select'), name)
  const field = key => view.querySelector('[name="' + key + '"]')
  function add() { click(view.querySelector('button')) }
  function equip() {
    add()
    expect(read().inventory).toHaveLength(1)
    click(root.querySelector('[aria-label="Equip ' + name + ' (Echo)"]'))
    render(<CharacterSheet key="reload" />)
    const saved = read()
    const active = equipmentLoadout(saved).activeArmor
    expect(active.name).toBe(name + ' (Echo)')
    const displayed = [...root.querySelectorAll('.overview-row-summary')].find(node =>
      [...node.querySelectorAll('span')].some(span => span.textContent === 'Speed'))
    return { active, saved, speed: displayed.querySelector('strong').textContent }
  }
  return { field, add, equip }
}

function check(sheet, active, name, modifiers = []) {
  const skill = characterSkills(sheet).find(s => s.name === name)
  return skillTotals(sheet, { ...skill, modifiers }, active).check
}

test('Prototype armor · access and designation required, Silent suit stacks only the highest equipment bonus (Future p. 75)', async () => {
  const { field, add, equip } = await gear('Silent suit')
  click(field('approved'))
  add()
  expect(read().inventory).toHaveLength(0)
  if (field('approved').checked) click(field('approved'))
  changeValue(field('designation'), 'Echo')
  add()
  expect(read().inventory).toHaveLength(0)
  click(field('approved'))
  click(field('surface'))
  expect(field('approved').checked).toBe(false)
  click(field('approved'))
  const { active, saved } = equip()
  expect(active).toMatchObject({ category: 'medium', purchaseDC: 24, hideBonus: 6, speedFeet: 30, armorPenalty: 0 })
  expect(check(saved, active, 'Hide').total).toBe('+8')
  expect(check(saved, null, 'Move Silently').total).toBe('+2')
  for (const amount of [0, 4, 12]) {
    const modifiers = amount ? [{ source: 'Quiet boots', type: 'equipment', amount }] : []
    const result = check(saved, active, 'Move Silently', modifiers)
    const expected = 2 + Math.max(10, amount)
    expect(result.total).toBe('+' + expected)
    expect(result.rollRows.reduce((sum, [, value]) => sum + value, 0)).toBe(expected)
  }
})

test('Prototype armor · sealed medium uses one Hide bonus and Gravlight caps speed and penalty (FUTURE-39, Future Tech p. 22)', async () => {
  const { field, equip } = await gear('Silent suit')
  changeValue(field('designation'), 'Echo')
  for (const key of ['surface', 'sealed', 'gravlight', 'approved']) click(field(key))
  const { active, saved, speed } = equip()
  expect(active).toMatchObject({ purchaseDC: 28, hideBonus: 10, nonproficientBonus: 2, maxDexBonus: 9, armorPenalty: 0, speedFeet: 30 })
  expect(check(saved, active, 'Hide').total).toBe('+12')
  expect(speed).toBe('30 ft')
})

test.each([true, false])('Prototype armor · Space combat suit uses Powered proficiency %s after reloading (FUTURE-43, FALLOUT-35)', async proficient => {
  const feats = ['light', 'medium', proficient ? 'powered' : 'heavy'].map(option => ({ name: 'Armor Proficiency', option }))
  const { field, equip } = await gear('Space combat suit', feats, 20)
  changeValue(field('designation'), 'Echo')
  for (const key of ['surface', 'gravlight', 'approved']) click(field(key))
  const { active, speed } = equip()
  expect(active).toMatchObject({ category: 'powered', powered: true, proficient, purchaseDC: 27,
    equipmentBonus: proficient ? 9 : 4, maxDexBonus: 2, armorPenalty: proficient ? -5 : -4,
    attackPenalty: proficient ? 0 : -4, hideBonus: 10 })
  expect(speed).toBe('15 ft')
})

test('Prototype armor · gadgets require one PL 7 host and keep its original stats across edits (Future p. 75, Future Tech p. 22)', async () => {
  const host = { name: 'Field shell', stockUnit: 'armor', kind: 'armor', category: 'light', progressLevel: 7,
    equipmentBonus: 3, nonproficientBonus: 1, armorPenalty: -1, dr: 0, speedFeet: 25 }
  const inventory = [
    { id: 'single', customEquipment: host, quantity: 1 },
    { id: 'stack', customEquipment: { ...host, name: 'Pair' }, quantity: 2 },
    { id: 'old', customEquipment: { ...host, name: 'Old', progressLevel: 6 }, quantity: 1 },
  ]
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'field', species: 'Human', feats: [],
    inventory, armor: [], equipped: { armorId: 'single', weaponIds: [] } })
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  for (const id of ['stack', 'old']) {
    const row = root.querySelector('#gear-row-' + id)
    expect(row.querySelector('.prototype-armor')).toBeNull()
  }
  click(root.querySelector('#gear-row-single summary'))
  const view = root.querySelector('#gear-row-single .prototype-armor')
  click(view.querySelector('summary'))
  const field = name => view.querySelector('[name="' + name + '"]')
  function submit() {
    click(field('approved'))
    click(view.querySelector('button'))
    return equipmentLoadout(read()).activeArmor
  }
  changeValue(field('designation'), 'Lark')
  click(field('surface'))
  click(field('gravlight'))
  const active = submit()
  expect(active).toMatchObject({ hideBonus: 4, nonproficientBonus: 2, armorPenalty: 0, speedFeet: 30 })
  expect(active.maxDexBonus).toBeUndefined()
  click(field('sealed'))
  expect(submit()).toMatchObject({ hideBonus: 10, nonproficientBonus: 2, speedFeet: 30 })
  const original = read().inventory[0]
  expect(original.customEquipment).toMatchObject(host)
  expect(prepareInventoryRow({ quantity: 2 }, original).row.armorPrototype).toBeUndefined()
  expect(prepareInventoryRow({ customEquipment: { ...host, category: 'medium' } }, original).row.armorPrototype).toBeUndefined()
  click(field('surface'))
  click(field('gravlight'))
  const restored = submit()
  expect(restored.hideBonus).toBeUndefined()
  expect(restored).toMatchObject({ nonproficientBonus: 1, armorPenalty: -1, speedFeet: 25 })
  click(field('surface'))
  expect(submit().hideBonus).toBe(10)
  const row = root.querySelector('#gear-row-single')
  for (const count of ['2', '1']) {
    const quantity = row.querySelector('[name=quantity]')
    changeValue(quantity, count)
    click(quantity.form.querySelector('[type=submit]'))
  }
  expect(row.querySelector('[name=surface]').checked).toBe(false)
  expect(equipmentLoadout(read()).activeArmor.hideBonus).toBeUndefined()
})

test('Prototype armor · resized powered suit loses special systems even after a later refit', () => {
  const suit = { name: 'Space combat suit (Echo)', stockUnit: 'armor', kind: 'armor', category: 'powered',
    progressLevel: 7, equipmentBonus: 9, nonproficientBonus: 3, armorPenalty: -7, dr: 0, speedFeet: 15 }
  const item = prepareInventoryRow({ customEquipment: suit, armorPrototype: { designation: 'Echo',
    model: 'Space combat suit', approved: true, surface: true, gravlight: true } }).row
  const fit = { species: 'Super Mutant', category: 'powered', type: 'resized' }
  const resized = prepareInventoryRow({ armorFit: fit }, item).row
  expect(resized.armorPrototype).toBeUndefined()
  const refit = prepareInventoryRow({ armorFit: { ...fit, type: 'purpose-built' } }, resized).row
  expect(refit.armorPrototype).toBeUndefined()
})
