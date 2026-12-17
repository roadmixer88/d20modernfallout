// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { STARTING_GEAR_ITEMS } from '../../../packages/compendium/starting-equipment.js'
import { oneHanderModifier } from '../../../packages/rules/paired-attacks.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { click, changeValue, render } from './test-dom.js'
import { weaponProfile } from './views/attack-profiles.jsx'

const actor = { ...sampleCharacter, created: true, id: 'hander',
  specialAbilities: [{ name: 'One Hander' }], feats: [{ name: 'Personal Firearms Proficiency' }] }

test.each([['browning-high-power', 1], ['m1-garand', -1]])('One Hander changes %s attacks once, leaving damage intact (Fallout pp. 15, 62–63)', (id, bonus) => {
  const weapon = { ...STARTING_GEAR_ITEMS[id], id }
  const profile = hero => weaponProfile(hero, { size: 'medium' }, null, weapon)
  const base = profile({ ...actor, specialAbilities: [] })
  const modified = profile(actor)
  expect(base.attack.modifier).toBe(4)
  expect(modified.attack.modifier).toBe(4 + bonus)
  expect(modified.attack.rows).toContainEqual(['One Hander', bonus])
  expect(modified.damageRoll).toEqual(base.damageRoll)
})

test('One Hander considers light and explicitly two-handed weapons, excluding natural and unarmed attacks', () => {
  expect(oneHanderModifier(actor, { size: 'Small' })).toBe(1)
  expect(oneHanderModifier(actor, { size: 'Large', weaponGroup: 'longarm' }, 'large')).toBe(-1)
  expect(oneHanderModifier(actor, { size: 'Medium', weaponGroup: 'shotgun' })).toBe(-1)
  expect(oneHanderModifier(actor, { name: 'Crossbow', size: 'Medium' })).toBe(-1)
  expect(oneHanderModifier(actor, { doubleWeapon: true })).toBe(-1)
  expect(oneHanderModifier(actor, { id: 'unarmed' })).toBe(0)
  expect(oneHanderModifier(actor, { id: 'natural-claw' })).toBe(0)
  expect(oneHanderModifier(actor, { id: 'old' })).toBeNull()
})

test('Overview, Combat and full attacks share One Hander even with a legacy weapon lacking size', () => {
  const weapon = { id: 'legacy', name: 'Legacy gun', attackType: 'Ranged', damage: '2d6', summary: '+4 attack' }
  saveCharacter(localStorage, { ...actor, attacks: [weapon], inventory: [] })
  const root = render(<CharacterSheet />)
  const attack = () => root.querySelector('[aria-label="Roll Legacy gun attack"]')
  expect(root.textContent).toContain('One Hander pending')
  changeValue(root.querySelector('.paired-attacks select:last-of-type option[value="two"]').parentElement, 'two')
  expect(attack().textContent).toContain('+3')
  click(root.querySelector('[aria-label="Roll Primary · Legacy gun attack 1"]'))
  expect(root.querySelector('.roll-entry').textContent).toContain('One Hander')
  changeValue(root.querySelector('#section'), 'combat')
  click(attack())
  expect(root.querySelector('.roll-entry').textContent).toContain('One Hander')
})
