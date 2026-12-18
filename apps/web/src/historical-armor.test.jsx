// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { historicalArmor, historicalProfile } from '../../../packages/compendium/historical-armor.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { equipmentLoadout } from './equipment.js'

test('Historical armor · eight portable presets match Table 2-11 (Past p. 28)', () => {
  expect(historicalArmor.map(row => {
    const suit = historicalProfile(row, row.speedAtBase30Feet)
    expect(suit.proficiency).toBe('Armor Proficiency (' + row.category + ')')
    expect(suit.progressLevel).toBeUndefined()
    expect(suit.price).toBeUndefined()
    expect(suit.dr).toBe(0)
    return [suit.name, suit.category, suit.equipmentBonus, suit.nonproficientBonus, suit.maxDexBonus,
      suit.armorPenalty, suit.speedFeet, suit.weightLb, row.purchaseDC, row.restriction]
  })).toEqual([
    ['Buff coat', 'light', 1, 1, 8, 0, 30, 5, 11, null],
    ['Studded leather', 'light', 3, 1, 5, -1, 30, 20, 13, null],
    ['Chemico body armor', 'light', 3, 1, 4, -3, 30, 6, 16, null],
    ['Breastplate', 'medium', 5, 2, 3, -4, 20, 30, 19, null],
    ['EOB body armor', 'medium', 4, 2, 3, -4, 20, 10, 18, 'Mil (+3)'],
    ['Three-quarter plate', 'heavy', 7, 3, 1, -6, 20, 45, 21, null],
    ['Sappenpanzer', 'heavy', 6, 3, 1, -5, 20, 22, 18, 'Mil (+3)'],
    ['M12 armor vest', 'heavy', 6, 3, 2, -4, 20, 12, 20, 'Mil (+3)'],
  ])
})

async function open(overrides) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'wearer', species: 'Human', created: true,
    feats: [], inventory: [], armor: [], ...overrides })
  const root = render(<CharacterSheet key="gear" />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const view = root.querySelector('.historical-armor')
  click(view.querySelector('summary'))
  return { root, view, confirm: () => click(view.querySelector('[name=acquired]')), add: () => click(view.querySelector('button')) }
}

test.each([true, false])('Historical armor · equip, reload and apply speed, Dex and penalty (proficient %s)', async proficient => {
  const feats = proficient ? ['light','medium','heavy'].map(option => ({ name: 'Armor Proficiency', option })) : []
  const { root, view, confirm, add } = await open({ feats })
  confirm()
  changeValue(view.querySelector('select'), 'Sappenpanzer')
  expect(view.textContent).toContain('Mil (+3)')
  add()
  expect(loadCharacter(localStorage).inventory).toEqual([])
  confirm()
  add()
  expect(view.querySelector('[name=acquired]').checked).toBe(false)
  click(root.querySelector('[aria-label="Equip Sappenpanzer"]'))
  render(<CharacterSheet key="reload" />)
  const saved = loadCharacter(localStorage)
  expect(saved.saves.find(row => row[0] === 'Wealth')[1]).toBe('+3')
  expect(equipmentLoadout(saved).activeArmor).toMatchObject({
    name: 'Sappenpanzer', equipmentBonus: proficient ? 6 : 3, armorPenalty: proficient ? 0 : -5,
  })
  const stat = label => [...root.querySelectorAll('.overview-row-summary')].find(node =>
    [...node.querySelectorAll('span')].some(span => span.textContent === label)).querySelector('strong').textContent
  expect(stat('Speed')).toBe('20 ft')
  expect(stat('Defense')).toBe(proficient ? '19' : '16')
})

test('Historical armor · nonstandard base speed needs a confirmed limit', async () => {
  const { view, confirm, add } = await open({ play: sampleCharacter.play.map(row => row[0] === 'Speed' ? ['Speed', '20 ft'] : row) })
  changeValue(view.querySelector('select'), 'Breastplate')
  confirm()
  add()
  expect(loadCharacter(localStorage).inventory).toEqual([])
  changeValue(view.querySelector('[name=speed]'), '15')
  add()
  expect(loadCharacter(localStorage).inventory[0].customEquipment.speedFeet).toBe(15)
})
