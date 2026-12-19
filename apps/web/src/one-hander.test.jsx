// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { STARTING_GEAR_ITEMS } from '../../../packages/compendium/starting-equipment.js'
import { handUse, oneHanderModifier } from '../../../packages/rules/paired-attacks.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { click, changeValue, render } from './test-dom.js'
import { weaponProfile } from './views/attack-profiles.jsx'

const actor = { ...sampleCharacter, created: true, id: 'hander',
  specialAbilities: [{ name: 'One Hander' }], feats: [{ name: 'Personal Firearms Proficiency' }] }

test.each([['Chain', 5], ['Whip', 1], ['legacy', 5]])('490a-M1 combat checks the specialized proficiency option %s', (option, expected) => {
  const name = 'Exotic Melee Weapon Proficiency'
  const proficiency = name + ' (Chain)'
  const feat = option === 'legacy' ? { name: proficiency } : { name, option }
  const hero = { ...actor, specialAbilities: [], feats: [feat, { name: 'Weapon Focus', option: 'Chain' }] }
  const weapon = { id: 'chain', name: 'Chain', proficiency, attackType: 'Melee', damage: '1d6' }
  expect(weaponProfile(hero, { size: 'medium' }, null, weapon).attack.modifier).toBe(expected)
})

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

test.each(['pipe-rifle', 'sawed-off-shotgun'])('FALLOUT-54 forbids pairing %s in either hand', id => {
  const attacks = [id, 'browning-high-power'].map(key => ({ ...STARTING_GEAR_ITEMS[key], id: key }))
  expect(handUse(attacks[0], 'large')).toBe('two')
  saveCharacter(localStorage, { ...actor, species: 'Human', inventory: [], attacks })
  const root = render(<CharacterSheet />)
  const panel = root.querySelector('.paired-attacks').closest('details')
  const [primary, off] = panel.querySelectorAll('select')
  expect(panel.querySelector('[aria-label^="Roll Primary"]').textContent).toContain('+3')
  changeValue(off, 'browning-high-power')
  expect(panel.textContent).toContain('require both hands')
  expect(panel.querySelector('[aria-label^="Roll Primary"]')).toBeNull()
  changeValue(primary, 'browning-high-power')
  changeValue(off, id)
  expect(panel.textContent).toContain('require both hands')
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

test.each([['one', '+5'], ['two', '+3']])('Overview, Combat and full attacks share One Hander use %s for legacy weapons', (use, bonus) => {
  const weapon = { id: 'legacy', name: 'Legacy gun', attackType: 'Ranged', damage: '2d6', summary: '+4 attack' }
  saveCharacter(localStorage, { ...actor, attacks: [weapon], inventory: [] })
  const root = render(<CharacterSheet />)
  const attack = () => root.querySelector('[aria-label="Roll Legacy gun attack"]')
  expect(root.textContent).toContain('One Hander pending')
  expect(attack().disabled).toBe(true)
  expect(root.querySelector('[aria-label="Roll Primary · Legacy gun attack 1"]')).toBeNull()
  changeValue(root.querySelector('.paired-attacks option[value="two"]').parentElement, use)
  expect(attack().textContent).toContain(bonus)
  const primary = root.querySelector('[aria-label="Roll Primary · Legacy gun attack 1"]')
  expect(primary.textContent).toContain(bonus)
  click(primary)
  expect(root.querySelector('.roll-entry').textContent).toContain('One Hander')
  changeValue(root.querySelector('#section'), 'combat')
  click(attack())
  expect(root.querySelector('.roll-entry').textContent).toContain(use === 'one' ? 'One Hander+1' : 'One Hander−1')
})

test.each([['one', '+5'], ['two', '+3']])('Fast Shot waits for One Hander use %s before spending the opportunity', (use, bonus) => {
  const weapon = { id: 'old', name: 'Legacy firearm', kind: 'firearm', attackType: 'Ranged', damage: '2d6', summary: '+4 attack' }
  saveCharacter(localStorage, { ...actor, specialAbilities: [...actor.specialAbilities, { name: 'Fast Shot' }],
    attacks: [weapon], inventory: [] })
  const root = render(<CharacterSheet />)
  click(root.querySelector('.quick-combat-link'))
  const distance = [...root.querySelectorAll('.attack-options label')].find(l => l.textContent.startsWith('Distance'))
  changeValue(distance.querySelector('input'), '5')
  changeValue(root.querySelector('#section'), 'overview')
  const shot = () => root.querySelector('[aria-label="Fast Shot · Legacy firearm"]')
  const used = () => loadCharacter(localStorage).abilityUses?.['round:fast-shot']
  expect(shot().disabled).toBe(true)
  click(shot())
  expect(used()).toBeFalsy()
  const hands = root.querySelector('.paired-attacks option[value="two"]').parentElement
  changeValue(hands, use)
  expect(root.querySelector('[aria-label="Roll Legacy firearm attack"]').textContent).toContain(bonus)
  expect(shot().disabled).toBe(false)
  click(shot())
  expect(used()).toBe(1)
  expect(root.querySelector('.roll-entry').textContent).toContain('One Hander')
})
