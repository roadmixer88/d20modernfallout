import { test, expect } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { progressionState, previewLevel } from '../../../packages/rules/advancement.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { classEntry } from '../../../packages/rules/class-entry.js'
import { defenseSituation } from '../../../packages/rules/defense.js'
import { progressionHero } from './campaign-fixtures.js'
import future from '../../../rules/converted/future-player-classes-part-1.json'

const actor = progressionHero('Human', [{ name: 'Strong', levels: 2 }])
const catalog = progressionCatalog(actor, listCampaignRules())
const state = progressionState(actor, catalog)
const option = name => state.options.find(o => o.hero.name === name)
const explorer = option('Expedition Explorer').hero
const grant = (levels, talents = [], features = {}) =>
  advancedFeatures({ ...actor, talents }, state, { hero: explorer, levels }, { features })

test('Class review excludes alternate campaign paths from advancement (Future 37–58, 153–174 and Past 37–97)', () => {
  for (const name of ['Bughunter', 'Purifier', 'Nuclear Nomad', 'Concord Administrator', 'Star Law Officer',
    'Mecha Jockey', 'Musketeer', 'Mesmerist', 'Spiritualist', 'Frontier Marshal', 'Gangster', 'Flying Ace', 'Scientist']) {
    expect(catalog.classes.some(hero => hero.name === name), name).toBe(false)
  }
})

test('Class review uses total level for AP and preserves Swindler and Lawbringer exceptions', () => {
  // Future pp. 17–36. The first rate already includes the human point.
  const humanRates = { Ambassador: 5, Dreadnought: 3, Engineer: 7, 'Ruins Explorer': 7,
    'Field Officer': 5, Swindler: 7, Technosavant: 7, Tracer: 5 }
  for (const [name, rate] of Object.entries(humanRates)) {
    expect(previewLevel(actor, catalog, state, option(name)).skillPoints, name).toBe(rate + 2)
  }
  // Compare actual levels 3 and 4 on a Ghoul. Project
  // awards in isolation from prerequisites, as in the level preview.
  for (const level of [2, 3]) {
    const hero = progressionHero('Ghoul', [{ name: 'Strong', levels: level }])
    const data = progressionCatalog(hero, listCampaignRules())
    const current = progressionState(hero, data)
    expect(current.options.length).toBe(52)
    for (const entry of current.options) {
      const name = entry.hero.name
      const base = entry.hero.basic ? 5 : ['Swindler','Lawbringer'].includes(name) ? 7 : 6
      const preview = previewLevel(hero, data, current, entry)
      expect(preview.actionPoints, name).toBe(base + level - 1)
      if (humanRates[name]) expect(preview.skillPoints, name).toBe(humanRates[name] - 1 + 2)
      if (name === 'Expedition Explorer') expect(preview.skillPoints).toBe(9)
    }
  }
})

test('Action awards · multiclass levels five and six ignore species adjustment', () => {
  for (const [level, half] of [[4, 2], [5, 3]]) {
    const hero = progressionHero('Super Mutant', [{ name: 'Strong', levels: 2 }, { name: 'Fast', levels: level - 2 }])
    const data = progressionCatalog(hero, listCampaignRules())
    const current = progressionState(hero, data)
    expect(current.options).toHaveLength(52)
    for (const entry of current.options) {
      const name = entry.hero.name
      const base = entry.hero.basic ? 5 : ['Swindler', 'Lawbringer'].includes(name) ? 7 : 6
      expect(previewLevel(hero, data, current, entry).actionPoints, name).toBe(base + half)
    }
  }
})

test('Class review Engineer requires electronic Craft at six ranks (Future pp. 21–22, FUTURE-09)', () => {
  for (const [name, decision] of [['Open Arms', '08'], ['Engineer', '09'], ['Reconfigure Weapon', '10'], ['Explorer Lore', '11']]) {
    const record = future.records.find(row => row.name === name)
    expect(record.notes.join(' ')).toContain('FUTURE-' + decision)
    expect(record.manualResolution).toBeUndefined()
  }
  expect(future.records.find(row => row.name === 'Open Arms').effects[0].value)
    .toMatchObject({ op: 'floor', args: [{ op: 'divide' }] })
  const skills = ['Computer Use','Craft (mechanical)','Knowledge (technology)','Repair'].map(name => ({ name, ranks: 6 }))
  for (const ranks of [5, 6]) {
    const hero = { ...actor, skills: [...skills, { name: 'Craft (electronic)', ranks }] }
    expect(classEntry(hero, state, option('Engineer')).eligible).toBe(ranks === 6)
  }
})

test('Class review Expedition Explorer entry and bonus lists stay separate from Ruins Explorer (Past pp. 35–36)', () => {
  const skills = [{ name: 'Spot', ranks: 4 }, { name: 'Survival', ranks: 6 }]
  const qualified = { ...actor, skills, feats: [{ name: 'Guide' }] }
  expect(classEntry(qualified, state, option(explorer.name)).eligible).toBe(true)
  expect(classEntry({ ...qualified, feats: [] }, state, option(explorer.name)).eligible).toBe(false)
  expect(explorer.progression.rows.filter(r => r.featureChoice === 'Bonus feat').map(r => r.level)).toEqual([4, 8])
  expect(explorer.advancement.bonusFeats.map(f => f.name).sort()).toEqual([
    'Aircraft Operation','Alertness','Animal Affinity','Cautious','Educated','Exotic Melee Weapon Proficiency',
    'Force Stop','Renown','Studious','Vehicle Dodge','Vehicle Expert','Windfall',
  ].sort())
})

test('Class review Expedition Explorer grants and upgrades Uncanny Dodge without Evasion (Past pp. 35–36)', () => {
  const first = grant(5).talents
  expect(first.map(t => t.name)).toEqual(['Uncanny Dodge 1'])
  expect(defenseSituation({ talents: first }, { flatFooted: true, hidden: true }).retained).toBe(true)
  expect(defenseSituation({ talents: first }, { position: 'Immobilized' }).losesDex).toBe(true)
  const second = grant(5, first).talents
  expect(second.map(t => t.name)).toEqual(['Uncanny Dodge 2'])
  expect(defenseSituation({ talents: second }, { flanked: true }).attack).toContainEqual(['Uncanny Dodge 2 prevents flanking', 0])
})

test('Class review Expedition Explorer chooses five distinct skills at INT 14 and gains Sidekick at ten (Past pp. 35–36)', () => {
  const [choice] = grant(7).choices
  expect(choice.count).toBe(5)
  expect(choice.options).toContain('Survival')
  expect(grant(7, [], { [choice.key]: Array(5).fill('Survival') }).errors.length).toBeGreaterThan(0)
  expect(grant(7, [], { [choice.key]: choice.options.slice(0,5) }).errors).toEqual([])
  expect(grant(10).features.map(f => f.name)).toEqual(['Sidekick'])
})
