// @vitest-environment jsdom
import React from 'react'
import { test, expect, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { click, changeValue, render } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { activateAbility, advanceAbilities, availableAbilities, consumeRoll } from '../../../packages/rules/activations.js'
import { activeOath, updateOaths } from '../../../packages/rules/allegiances.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { exposureAfterFeats } from '../../../packages/rules/feat-actions.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { levelAwards } from '../../../packages/rules/level-awards.js'

const hero = (name, fields = {}) => ({ ...sampleCharacter, id: 'actor', created: true,
  feats: [{ name }], species: 'Human', ...fields })
const button = (root, label) => [...root.querySelectorAll('button')].find(node => node.textContent === label)

test.each([15,16])('Mounted Combat Ride %i must beat 15 and consumes the reaction even on a tie (Apocalypse p. 59)', total => {
  const actor = hero('Mounted Combat')
  const request = { id: 'apocalypse.feat.mounted-combat', input: 15 }
  const check = { resolveCheck: () => ({ modifier: 1, targets: ['skill.ride.check'] }), roll: () => total }
  const result = activateAbility(actor, [], request, check)
  expect(result.message).toContain(total > 15 ? 'Hit negated' : 'The mount is hit')
  saveCharacter(localStorage, result.updated)
  const saved = loadCharacter(localStorage)
  expect(activateAbility(saved, [], request, check).error).toContain('No uses left')
  const next = advanceAbilities(saved, { type: 'round' }).updated
  expect(activateAbility(next, [], request, check).error).toBeUndefined()
})

test('Oathbound promotes the oath and grants +3 aid plus Improved Aid Another only to allies who share it (Future p. 14, Core p. 29)', () => {
  const actor = updateOaths(hero('Oathbound', { feats: [{ name: 'Oathbound', option: 'Town' }],
    talents: [{ name: 'Improved Aid Another' }] }), ['Family','Town'])
  expect(actor.allegiances).toEqual(['Town','Family'])
  const aid = allegiance => activateAbility(actor, [{ ...sampleCharacter, id: 'ally', allegiances: [allegiance] }],
    { id: 'future.feat.oathbound-aid-attack', targets: ['ally'] }, {})
  expect(aid('Family').error).toContain('eligible recipients')
  expect(conditionTotal(aid('town').others[0], 'attack.roll')).toBe(4)
  const ready = activateAbility(actor, [], { id: 'future.feat.oathbound-attack' }, {}).updated
  expect(conditionTotal(ready, 'attack.roll')).toBe(1)
  expect(conditionTotal(consumeRoll(ready, ['attack.roll']), 'attack.roll')).toBe(0)
  const broken = updateOaths(ready, ['Family'])
  expect(conditionTotal(broken, 'attack.roll')).toBe(0)
  expect(activeOath(updateOaths(broken, ['Town']))).toBeUndefined()
})

test('Mounted Combat uses the sheet Ride check and prevents another attempt until the next round (Apocalypse p. 59)', () => {
  saveCharacter(localStorage, hero('Mounted Combat'))
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('[aria-label="Situational ability"]'), 'apocalypse.feat.mounted-combat')
  const field = [...root.querySelectorAll('label')].find(node => node.textContent.startsWith('Attack total against mount'))
  changeValue(field.querySelector('input'), '18')
  const react = button(root, 'Roll to activate Mounted Combat')
  click(react)
  expect(root.querySelector('.roll-entry').textContent).toContain('Mounted Combat · DC 19')
  expect(react.disabled).toBe(true)
  click(button(root, 'Next round'))
  expect(react.disabled).toBe(false)
})

test('Oathbound can only be taken again for a different oath once broken (Future p. 14)', () => {
  const actor = hero('Oathbound (Town)', { allegiances: ['Town','Family'] })
  const ambassador = progressionCatalog(actor, listCampaignRules()).classes.find(c => c.name === 'Ambassador')
  const option = { hero: ambassador, row: { feature: 'Bonus feat' }, projected: { attack: 5 } }
  const state = { held: [], next: { level: 9, featNumbers: [], classSkillMaxRanks: 12 } }
  const award = (sheet, name) => levelAwards(sheet, state, option, { bonus: { id: 'future.feat.oathbound', option: name, confirmed: true } })
  expect(award(actor, 'Family').errors.length).toBeGreaterThan(0)
  const broken = updateOaths(actor, actor.allegiances, true)
  expect(award(broken, 'Town').errors.length).toBeGreaterThan(0)
  expect(award(broken, 'Family').errors).toEqual([])
})

test('Oathbound can be broken permanently without abandoning the allegiance (Future p. 14)', () => {
  saveCharacter(localStorage, hero('Oathbound (Settlement council)'))
  const root = render(<CharacterSheet />)
  click(button(root, 'Campaign & notes'))
  click(button(root, 'Break oath to Settlement council'))
  const saved = loadCharacter(localStorage)
  expect(saved.allegiances).toEqual(['Settlement council'])
  expect(availableAbilities(saved).some(row => row.name.startsWith('Oathbound'))).toBe(false)
})

test('Rad Soaker reduces source intensity once and uses the greater reduction with Radiation Resistance (Apocalypse p. 59, Future pp. 81–82)', () => {
  const actor = hero('Rad Soaker')
  expect(exposureAfterFeats(actor, 'Mild').dc).toBeNull()
  expect(exposureAfterFeats(actor, 'Severe')).toMatchObject({ degree: 'High', dc: 21 })
  saveCharacter(localStorage, { ...actor, mutations: ['Radiation Resistance'] })
  const root = render(<CharacterSheet />)
  const label = [...root.querySelectorAll('label')].find(node => node.textContent.startsWith('Radiation exposure after'))
  changeValue(label.querySelector('select'), 'Severe')
  expect(label.textContent).toContain('Moderate · Fortitude DC 18')
})

test('Ultra Immune System converts drain into recoverable damage on the saved sheet (Future p. 16)', () => {
  saveCharacter(localStorage, hero('Ultra Immune System'))
  const root = render(<CharacterSheet />)
  const label = [...root.querySelectorAll('label')].find(node => node.textContent.startsWith('Drain amount'))
  changeValue(label.querySelector('input'), '2')
  click(button(root, 'Record temporary damage'))
  const saved = loadCharacter(localStorage)
  expect(saved.abilities.find(row => row.key === 'CON').score).toBe(12)
  expect(getAbilityCheck(saved, 'CON').effectiveScore).toBe(10)
})

test.each([['Unarmed attack','Unarmed damage'],['Primary · Unarmed strike attack 1','Primary · Unarmed strike damage']])(
  'Nerve Pinch replaces damage on %s for a failed Fortitude save (Future p. 14)', (attack, damage) => {
    saveCharacter(localStorage, hero('Nerve Pinch', { attacks: [], inventory: [], level: 7 }))
    const root = render(<CharacterSheet />)
    const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
    try {
      click(root.querySelector('[aria-label="Roll ' + attack + '"]'))
      expect(root.textContent.includes('Fortitude DC 15')).toBe(true)
      click(button(root, 'Failed save · Roll paralysis'))
      expect(root.querySelector('.roll-entry').textContent).toContain('Nerve Pinch')
      expect(root.querySelector('[aria-label="Roll ' + damage + '"]').disabled).toBe(true)
      expect(button(root, 'Failed save · Roll paralysis')).toBeUndefined()
    } finally { random.mockRestore() }
  })
