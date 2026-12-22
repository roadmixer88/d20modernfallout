import { expect, test } from 'vitest'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { levelSkillOptions } from '../../../packages/compendium/skills.js'
import { generalFeats } from '../../../packages/compendium/feat-options.js'
import { basicClasses } from '../../../packages/compendium/character-creation.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { classEntry } from '../../../packages/rules/class-entry.js'
import { sampleCharacter } from './sample.js'

const catalog = progressionCatalog(sampleCharacter, listCampaignRules())
const state = progressionState(sampleCharacter, catalog)
const advanced = state.options.filter(o => !o.hero.basic)
const options = Object.fromEntries(advanced.map(option => [option.hero.name, option]))
const check = (name, character, facts = {}) => classEntry(character, state, options[name], facts)
const ranks = (names, ranks = 6) => names.map(name => ({ name, ranks }))

test('all 46 published classes have executable prerequisites and catalog references', () => {
  const qualified = {
    skills: levelSkillOptions({}).map(({ id }) => ({ id, ranks: 10 })),
    feats: generalFeats, talents: basicClasses.flatMap(c => c.advancement.talents),
    specialAbilities: [{ name: 'Fear the Reaper' }],
  }
  expect(advanced).toHaveLength(46)
  for (const option of advanced) {
    const high = { current: { attack: 6 } }
    const { checks } = classEntry(qualified, high, option)
    const facts = Object.fromEntries(checks.filter(c => c.key).map(c => [c.key, true]))
    expect(checks.length).toBeGreaterThan(0)
    expect(classEntry(qualified, high, option, facts).checks.filter(c => !c.met), option.hero.name).toEqual([])
    expect(classEntry({}, state, option).eligible, option.hero.name).toBe(false)
  }
})

// Core PDF pp. 40–42, 166–167, 171–172.
test('projected attack, skill totals, and manual confirmation cannot replace entry requirements', () => {
  const soldier = { ...sampleCharacter, skills: ranks(['Knowledge (tactics)'], 3) }
  const option = { ...options.Soldier, projected: { attack: 3 } }
  expect(classEntry(soldier, state, option, { attack: true }).eligible).toBe(false)
  expect(classEntry(soldier, { current: { attack: 3 } }, option).eligible).toBe(true)
  const skills = [{ name: 'Hide', ranks: 5.5, total: '+10' }, { name: 'Move Silently', ranks: 6 }]
  expect(check('Infiltrator', { skills }).eligible).toBe(false)
  expect(check('Infiltrator', { skills: ranks(['Hide', 'Move Silently']) }).eligible).toBe(true)
  expect(classEntry({}, state, { ...options.Soldier, continuing: true }).eligible).toBe(true)
})

// Past PDF pp. 35–36, Future pp. 24–26, Core pp. 184–186.
test('each Explorer and each specialty use the correct list without pooling ranks', () => {
  const explorer = {
    skills: [...ranks(['Search', 'Survival', 'Knowledge (earth and life sciences)']),
      ...ranks(['Knowledge (history)', 'Knowledge (physical sciences)'], 2)],
    talents: ['Aware'],
  }
  expect(check('Ruins Explorer', explorer).eligible).toBe(false)
  explorer.skills.push(...ranks(['Knowledge (theology and philosophy)'], 4))
  expect(check('Ruins Explorer', explorer).eligible).toBe(true)
  expect(check('Expedition Explorer', explorer).eligible).toBe(false)
  const performer = { skills: [...ranks(['Diplomacy']), ...ranks(['Perform (sing)', 'Perform (act)'], 3)], feats: ['Renown'] }
  expect(check('Personality', performer).eligible).toBe(false)
})

// Fallout PDF pp. 29–30, 34–37, 42–44.
test('traits and Reaver background are independent checks', () => {
  const ghoul = { species: 'Ghoul', skills: ranks(['Bluff', 'Knowledge (history)', 'Knowledge (streetwise)']) }
  expect(check('Old Ass Ghoul', ghoul).eligible).toBe(false)
  expect(check('Old Ass Ghoul', { ...ghoul, specialAbilities: [{ name: 'Fear the Reaper' }] }).eligible).toBe(true)
  const reaver = { species: 'Human', background: 'Reaver',
    skills: ranks(['Bluff', 'Computer Use', 'Craft (mechanical)', 'Knowledge (technology)']) }
  expect(check('Cult of Tech', reaver).eligible).toBe(true)
  expect(check('Cult of Tech', { ...reaver, background: 'Tribal' }, { background: true }).eligible).toBe(false)
})

test('Deathclaws can choose either path once regardless of gender or sex', () => {
  const sheet = { species: 'Deathclaw', gender: 'Agender', sex: 'Male',
    skills: ranks(['Diplomacy', 'Intimidate', 'Move Silently', 'Spot']) }
  const entry = (name, classes, attack = 4) => classEntry({ ...sheet, classes }, { current: { attack } }, options[name])
  for (const [chosen, other] of [['Den Leader', 'Pack Alpha'], ['Pack Alpha', 'Den Leader']]) {
    expect(entry(chosen, []).eligible).toBe(true)
    expect(entry(chosen, [], 3).eligible).toBe(false)
    expect(entry(chosen, [{ id: options[other].hero.id, levels: 1 }]).eligible).toBe(false)
  }
  expect(entry('Pack Alpha', [{ name: 'Den Mother', levels: 2 }]).eligible).toBe(false)
})

// D20 Future PDF pp. 20–21 and 30–31. Duplicate talents do not count twice.
test('talent prerequisites count distinct qualifying talents', () => {
  const swindler = { skills: ranks(['Bluff', 'Disguise', 'Gamble']), talents: ['Charm', 'Charm'] }
  expect(check('Swindler', swindler).eligible).toBe(false)
  expect(check('Swindler', { ...swindler, talents: ['Charm', 'Fast-Talk'] }).eligible).toBe(true)
  expect(check('Dreadnought', { skills: ranks(['Intimidate']), feats: ['Improved Damage Threshold'],
    talents: ['Stamina', 'Second Wind'] }).eligible).toBe(true)
})

// Apocalypse PDF pp. 62, 84–85, 95–96. Campaign adjudication APOCALYPSE-06.
test('effective Salvager rank minimum, allegiance and mutation checks cannot bypass known facts', () => {
  const salvager = { skills: ranks(['Disable Device', 'Repair', 'Search']), feats: ['Expert Scrounger'] }
  expect(check('Salvager', salvager).eligible).toBe(false)
  salvager.skills[2].ranks = 8
  expect(check('Salvager', salvager).eligible).toBe(true)
  const law = { skills: ranks(['Gather Information', 'Survival'], 10), feats: ['Weapon Focus (specialty)', 'Track'] }
  const facts = { primaryAllegiance: true, localCode: true }
  const lawbringer = sheet => classEntry(sheet, { current: { attack: 6 } }, options.Lawbringer, facts)
  expect(lawbringer({ ...law, allegiances: [] }).eligible).toBe(false)
  expect(lawbringer({ ...law, allegiances: ['Minutemen'] }).eligible).toBe(true)
  const mutant = { skills: ranks(['Concentration']), mutationsEnabled: true }
  const evolution = mutations => check('Evolutionary', { ...mutant, mutations }, { mutationCount: true, mutationCost: true })
  expect(evolution([]).eligible).toBe(false)
  expect(evolution([{ mp: 8 }]).eligible).toBe(false)
  expect(evolution([{ mp: 4 }, { mp: 3 }]).eligible).toBe(false)
  expect(evolution([{ mutationPointCost: 4 }, { mutationPointCost: 4 }]).eligible).toBe(true)
})
