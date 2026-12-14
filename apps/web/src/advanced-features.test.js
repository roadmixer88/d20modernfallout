import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { sampleCharacter } from './sample.js'

const catalog = progressionCatalog(sampleCharacter, listCampaignRules())
const classes = catalog.classes.filter(h => !h.basic && !h.id.startsWith('fallout.'))
function grant(name, levels, features = {}, overrides = {}) {
  const hero = classes.find(h => h.name === name)
  return advancedFeatures({ ...sampleCharacter, ...overrides }, {}, { hero, levels }, { features })
}

test('every advanced table row has live compendium references except dedicated bonus feat rows', () => {
  expect(classes).toHaveLength(25)
  for (const hero of classes) {
    for (const row of hero.progression.rows) {
      const { features, errors } = grant(hero.name, row.level)
      expect(errors.filter(e => e.startsWith('Missing'))).toEqual([])
      expect(Boolean(features.length), hero.name + ' ' + row.level).toBe(!/^bonus feat$/i.test(row.featureChoice))
      for (const feature of features) {
        expect(feature.details.find(([label]) => label === 'Benefit')[1]).toBeTruthy()
        expect(feature.details.find(([label]) => label === 'Source')[1]).toMatch(/PDF \d+/)
      }
    }
  }
})

// Core Rulebook PDF pp. 166–167. Keep the prior specialization for later awards.
test('Soldier chooses a focus once and specializes in a known focus', () => {
  const { choices, errors } = grant('Soldier', 1)
  expect(errors).toHaveLength(1)
  const choice = choices[0].options[0]
  const first = grant('Soldier', 1, { [choices[0].key]: choice })
  expect(first.errors).toEqual([])
  expect(first.feats[0]).toMatchObject({ name: 'Weapon Focus', option: choice })
  const held = { specialAbilities: first.features, feats: first.feats }
  const key = 'core.rule.soldier-weapon-specialization'
  expect(grant('Soldier', 2, { [key]: 'not acquired' }, held).errors).toHaveLength(1)
  const second = grant('Soldier', 2, { [key]: choice }, held)
  expect(second.errors).toEqual([])
  const fifth = grant('Soldier', 5, {}, { specialAbilities: second.features })
  expect(fifth.features[0].option).toBe(choice)
  expect(fifth.choices).toHaveLength(0)
})

// Core PDF pp. 172, 177, 180 and 185.
test('Skill Mastery requires distinct class skills and Personality adds a cross-class skill once', () => {
  const [choice] = grant('Infiltrator', 5).choices
  expect(choice.count).toBe(5)
  expect(choice.options).toContain('Hide')
  expect(grant('Infiltrator', 5, { [choice.key]: Array(5).fill('Hide') }).errors).toHaveLength(1)
  expect(grant('Infiltrator', 5, { [choice.key]: choice.options.slice(0, 5) }).errors).toEqual([])
  const key = 'core.rule.personality-bonus-class-skill'
  const first = grant('Personality', 2, { [key]: 'Climb' })
  expect(first.errors).toEqual([])
  expect(grant('Personality', 7, {}, { specialAbilities: first.features }).choices[0].options).not.toContain('Climb')
  const craft = 'core.rule.techie-mastercraft'
  const electronic = grant('Techie', 5, { [craft]: 'Craft (electronic)' })
  expect(grant('Techie', 10, {}, { specialAbilities: electronic.features }).choices[0].options).toEqual(['Craft (electronic)'])
})

// d20 Past pp. 35–36, D20 Future pp. 22–26 and 34–36.
test('Explorers, Technosavant and Engineer apply distinct grants and prevent duplicates', () => {
  expect(grant('Expedition Explorer', 1).features.map(f => f.name)).toEqual(['Track', 'Sweep'])
  expect(grant('Expedition Explorer', 2).features.map(f => f.name)).toEqual(['Trailblazing'])
  const key = 'past.rule.explorer-bonus-language'
  const third = grant('Expedition Explorer', 3, { [key]: 'Spanish', [key + '-writing']: 'Has a written form' })
  expect(third.languages).toEqual([{ name: 'Spanish', literate: true }])
  expect(third.feats[0].name).toBe('Endurance')
  expect(grant('Ruins Explorer', 1, {}, { feats: [{ name: 'Track' }] }).feats.map(f => f.name)).toEqual(['Guide'])
  expect(grant('Technosavant', 1).languages).toEqual([{ name: 'Technocant', literate: true }])
  const builder = grant('Engineer', 1, { 'future.rule.engineer-builder': ['Craft Chemical', 'Craft Mechanical'] })
  expect(builder.feats[0]).toMatchObject({ name: 'Builder', option: 'Craft Chemical, Craft Mechanical' })
  expect(grant('Engineer', 6).features.map(f => f.name)).toEqual(['Craft XP Reserve'])
})

// Apocalypse pp. 85 and 95–96, APOCALYPSE-02/03.
test('Community Support follows allegiance and the final Evolutionary level grants Development plus 4 MP', () => {
  expect(grant('Lawbringer', 1).features[0].tradeGoodsTU).toBe(10)
  expect(grant('Lawbringer', 4, { 'community-support': 'Retained' }).features.at(-1).tradeGoodsTU).toBe(20)
  expect(grant('Lawbringer', 4, { 'community-support': 'Lost' }).features).toHaveLength(1)
  const key = 'apocalypse.rule.evolutionary-development'
  const first = grant('Evolutionary', 1, { [key]: 'Re-Evolution' })
  const tenth = grant('Evolutionary', 10, { [key]: 'Conceal Mutations' }, { specialAbilities: first.features })
  expect(tenth.choices[0].options).not.toContain('Re-Evolution')
  expect(tenth.features[1].mutationPoints).toBe(4)
  expect(tenth.errors).toEqual([])
})
