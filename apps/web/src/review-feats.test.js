// @vitest-environment jsdom
import React from 'react'
import { test, expect, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { click, render } from './test-dom.js'
import { improvisedAttack, namedOptions } from '../../../packages/rules/attack-options.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { previewFeats } from '../../../packages/rules/feat-preview.js'
import { resolveEvolutionary } from '../../../packages/rules/evolutionary.js'
import { sampleCharacter } from './sample.js'
import { activateAbility, availableAbilities, consumeRoll } from '../../../packages/rules/activations.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { mutationBoosts } from '../../../packages/rules/unarmed.js'

const catalog = progressionCatalog(sampleCharacter, listCampaignRules())

test.each([
  [{ name: 'Thick Hide', dealsHitPointDamage: false }, false],
  ['Thick Hide', false], ['Venomous Bite', false],
  [{ name: 'Venomous Bite', dealsHitPointDamage: true }, false],
  ['Fangs', true], ['Acidic Saliva', true], ['Claws', true],
])('Mutation Damage Boost only allows HP damage from %j (Apocalypse p. 59, Future pp. 204–210)', (mutation, eligible) => {
  const name = mutation.name ?? mutation
  const changes = { mutations: [mutation], abilities: [{ key: 'CON', score: 13 }] }
  expect(mutationBoosts({ ...changes, feats: [{ name: 'Mutation Damage Boost', option: name }] })).toHaveLength(Number(eligible))
  expect(preview('Evolutionary', 'Mutation Damage Boost', changes)).toBe(eligible ? 'available' : 'blocked')
})

test('Mutation Damage Boost tracks manual attacks with one use at negative Constitution (Apocalypse p. 59)', () => {
  const hero = { ...sampleCharacter, mutations: ['Shocker'], feats: [{ name: 'Mutation Damage Boost', option: 'Shocker' }],
    abilities: sampleCharacter.abilities.map(ability => ability.key === 'CON' ? { ...ability, score: 8, mod: '−1' } : ability) }
  const ability = availableAbilities(hero).find(item => item.name === 'Mutation Damage Boost · Shocker')
  expect(ability.limit).toEqual({ period: 'day', uses: 1 })
  const request = { id: ability.id }
  const first = activateAbility(hero, [], request, {}).updated
  expect(activateAbility(first, [], request, {}).error).toContain('No uses left')
})

test('Fight with Anything removes the improvised penalty (Apocalypse p. 59)', () => {
  const club = improvisedAttack(sampleCharacter, { size: 'medium' }, 'Medium')
  const attack = feats => namedOptions({ ...sampleCharacter, feats }, null, club, club.attackType, club.damage, {}).attack
  expect(attack([])).toContainEqual(['Improvised', -4])
  expect(attack([{ name: 'Fight with Anything' }])).not.toContainEqual(['Improvised', -4])
})

test('Rad Soaker reduces the exposure grade before the save without stacking (Apocalypse p. 59)', () => {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'rad', created: true, feats: [{ name: 'Rad Soaker' }] })
  const root = render(React.createElement(CharacterSheet))
  expect(root.querySelector('[aria-label="Roll Fortitude versus radiation"]')).toBeTruthy()
  expect(root.textContent.includes('Mild exposure has no effect')).toBe(true)
  expect(root.textContent.includes('Does not stack with Radiation Resistance')).toBe(true)
})

test('Mutation Damage Boost spends on a miss, adds one die on a hit and tracks each mutation across reload (Apocalypse p. 59)', () => {
  const mutations = ['Fangs', 'Claws']
  saveCharacter(localStorage, { ...sampleCharacter, id: 'boost', species: 'Human', created: true,
    attacks: [], inventory: [], mutations, feats: mutations.map(option => ({ name: 'Mutation Damage Boost', option })) })
  const root = render(React.createElement(CharacterSheet))
  const boost = name => root.querySelector('[aria-label="Boost ' + name + ' damage"]')
  const roll = label => click(root.querySelector('[aria-label="Roll ' + label + '"]'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
  try {
    click(boost('Fangs'))
    random.mockReturnValueOnce(0)
    roll('Fangs attack')
    roll('Fangs damage')
    expect(root.querySelector('.roll-entry').textContent).not.toContain('Mutation Damage Boost')
    click(boost('Primary · Fangs'))
    roll('Primary · Fangs attack 1')
    roll('Primary · Fangs damage')
    expect(root.querySelector('.roll-entry').textContent).toContain('Mutation Damage Boost (1d6')
    roll('Primary · Fangs damage')
    expect(root.querySelector('.roll-entry').textContent).not.toContain('Mutation Damage Boost')
    expect(loadCharacter(localStorage).abilityUses['day:mutation-boost:Fangs']).toBe(2)
    render(React.createElement(CharacterSheet, { key: 'reload' }))
    expect(boost('Fangs').disabled).toBe(true)
    expect(boost('Claws').disabled).toBe(false)
    click([...root.querySelectorAll('button')].find(button => button.textContent === 'New day'))
    expect(boost('Fangs').disabled).toBe(false)
  } finally { random.mockRestore() }
})
function preview(className, name, changes, attack = 5) {
  const hero = catalog.classes.find(row => row.name === className)
  const option = { hero, row: { feature: 'Bonus feat' }, projected: { attack } }
  const state = { held: [], next: { level: 12, featNumbers: [], classSkillMaxRanks: 15 } }
  const actor = { ...sampleCharacter, species: 'Human', feats: [], ...changes }
  return previewFeats(actor, state, option).bonus.find(row => row.name === name).status
}

test('Imported feat thresholds at CON 13 and BAB +4 (Future pp. 14, 16 and Apocalypse p. 59)', () => {
  const constitution = score => preview('Dreadnought', 'Ultra Immune System', { abilities: [{ key: 'CON', score }] })
  expect(constitution(12)).toBe('blocked')
  expect(constitution(13)).toBe('available')
  for (const [hero, feat] of [['Salvager', 'Fight with Anything'], ['Tracer', 'Nerve Pinch']]) {
    const character = { feats: [{ name: 'Combat Martial Arts' }] }
    expect(preview(hero, feat, character, 3)).toBe('blocked')
    expect(preview(hero, feat, character, 4)).toBe('available')
  }
})

test.each([
  [10,10,5,'available','available'], [9,10,5,'review','available'],
  [10,9,5,'review','available'], [10,10,4,'review','available'],
  [8,8,0,'review','available'], [7,8,5,'review','review'], [8,7,5,'review','review'],
])('FUTURE-02 Technosavant Craft and Knowledge ranks %i/%i/%i (Future p. 13)', (electronic, mechanical, science, cybernetics, master) => {
  const skills = [{ name: 'Craft (electronic)', ranks: electronic }, { name: 'Craft (mechanical)', ranks: mechanical },
    { name: 'Knowledge (earth and life sciences)', ranks: science }]
  expect(preview('Technosavant', 'Craft Cybernetics', { skills })).toBe(cybernetics)
  expect(preview('Technosavant', 'Mastercrafter', { skills })).toBe(master)
})

test.each([
  ['Road Warrior','Rad Soaker','Great Fortitude'],
  ['Tracer','Nerve Pinch','Combat Martial Arts'],
])('Imported bonus eligibility for %s and %s (Apocalypse p. 59, Future p. 14)', (hero, feat, name) => {
  expect(preview(hero, feat, {})).toBe('blocked')
  expect(preview(hero, feat, { feats: [{ name }] })).toBe('available')
})

test.each([['Mounted Combat','Ride',1],['Shrewd Bargainer','Diplomacy',4],['Thrifty Mechanic','Repair',8]])(
  'Imported %s uses %s ranks at the class bonus picker (Apocalypse pp. 59–60)', (feat, name, minimum) => {
    const check = ranks => preview(name === 'Ride' ? 'Lawbringer' : 'Salvager', feat, { skills: [{ name, ranks }] })
    expect(check(minimum - 1)).toBe('review') // Training can still raise ranks this level.
    expect(check(minimum)).toBe('available')
  })

test.each(['mutationPurchase','replacement1'])('Mutation Immunity prevents %s and preserves banked MP (Apocalypse pp. 59, 95–96)', key => {
  const exchange = key === 'replacement1'
  const actor = { classes: [{ name: 'Evolutionary', levels: 4 }], feats: [{ name: 'Mutation Immunity' }],
    mutations: exchange ? [{ name: 'Elasticity' }] : [], mutationPoints: 4, drawbacks: [] }
  const grants = { features: exchange ? [{ development: 'Re-Evolution', details: [] }] : [], errors: [], choices: [], replaces: [] }
  const features = { [key]: 'Thick Hide · 3 MP', ...(exchange && { removeMutation1: '1. Elasticity · 4 MP' }) }
  const changes = resolveEvolutionary(actor, grants, { features }, catalog)
  expect(grants.errors.join()).toContain('Mutation Immunity')
  expect(grants.choices.some(choice => choice.key === key)).toBe(false)
  expect(changes.mutationPoints).toBe(4)
  expect(changes.mutations ?? []).toEqual([])
})

test.each([
  ['Expert Scrounger', 'Scavenger', 'search', 5],
  ['Shrewd Bargainer', 'Bargainer', 'diplomacy', 2],
])('%s augments the applicable Salvager check once (Apocalypse pp. 59–60, 62–63)', (feat, ability, skill, value) => {
  const actor = { ...sampleCharacter, classes: [{ name: 'Salvager', levels: 4 }], feats: [] }
  const find = (hero, name) => availableAbilities(hero, []).find(action => action.name === name)
  const activate = (hero, name) => activateAbility(hero, [], { id: find(hero, name).id }, {}).updated
  const target = 'skill.' + skill + '.check'
  expect(find(actor, feat)).toBeUndefined()
  const ready = activate({ ...actor, feats: [{ name: feat }] }, feat)
  expect(conditionTotal(ready, target)).toBe(value)
  const both = activate(ready, ability)
  expect(conditionTotal(consumeRoll(both, ['skill.jump.check']), target)).toBe(value + 2)
  expect(conditionTotal(consumeRoll(both, [target]), target)).toBe(0)
})
