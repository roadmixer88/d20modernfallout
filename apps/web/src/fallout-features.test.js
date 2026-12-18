import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { falloutFeatures } from '../../../packages/rules/fallout-features.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { focusOptions, focusSelections } from '../../../packages/rules/advanced-focus.js'

const sheet = { ...sampleCharacter, species: 'Human' }
const catalog = progressionCatalog(sheet, listCampaignRules())
const state = progressionState(sheet, catalog)
const classes = state.options.filter(option => option.hero.id.startsWith('fallout.class.'))

function grant(name, level, features = {}, character = sheet) {
  const option = classes.find(item => item.hero.name === name)
  const row = option.hero.progression.rows.find(row => row.level === level)
  return falloutFeatures(character, state, { ...option, levels: level, row: { feature: row.featureChoice } }, { features })
}

test('each Fallout class row either resolves to a sourced feature or defers its bonus feat to the award picker', () => {
  expect(classes).toHaveLength(21)
  for (const { hero } of classes) {
    for (const { level, featureChoice } of hero.progression.rows) {
      const character = { ...sheet, feats: [...sheet.feats, { name: 'Weapon Focus (Grapple)' }] }
      const { choices } = grant(hero.name, level, {}, character)
      const answers = Object.fromEntries(choices.map(({ key, options, count }) =>
        [key, count > 1 ? options.slice(0, count) : options[0]]))
      const result = grant(hero.name, level, answers, character)
      expect(result.errors, hero.name + ' ' + level).toEqual([])
      if (featureChoice === 'Bonus Feat') {
        expect(result.features).toEqual([])
        expect(result.feats).toEqual([])
      } else {
        expect(result.features).toHaveLength(1)
        expect(result.features[0].details.at(-1)[1]).toContain('Fallout d20 Rules.pdf · PDF ')
      }
    }
  }
})

test('Knight training checks prerequisites and automatic grants avoid duplicates (Fallout PDF pp. 23–25, 34)', () => {
  const training = grant('Knight', 1).choices[0]
  expect(training.options).toContain('Brawl')
  expect(training.options).not.toContain('Improved Brawl')
  expect(grant('Knight', 1, { trainingFeat: 'Improved Brawl' }).errors).toHaveLength(1)
  expect(grant('Knight', 1, { trainingFeat: 'Brawl' }).feats[0].id).toBe('core.feat.brawl')
  const energy = grant('Paladin', 1).feats[0]
  expect(grant('Cult of Tech', 1, {}, { ...sheet, feats: [energy] }).feats).toEqual([])
  expect(grant('Paladin', 5).feats[0].name).toBe('Armor Proficiency (powered)')
})

test('Peacekeeper inherits the distinct second focus and resident scope (Fallout pp. 28, 43, FALLOUT-28)', () => {
  const first = grant('Peacekeeper', 1, { focus: 'Grapple' })
  const prior = { ...sheet, feats: first.feats, specialAbilities: first.features }
  expect(focusSelections(prior)).toEqual(['Grapple'])
  expect(focusOptions(prior)).not.toContain('Grapple')
  expect(grant('Peacekeeper', 5, { focus: 'Grapple' }, prior).errors).toHaveLength(1)
  expect(grant('Peacekeeper', 5, { focus: 'Unarmed strike' }, prior).features[0].option).toBe('Unarmed strike')
  expect(grant('Peacekeeper', 4).features[0].details).toContainEqual(['Benefit', 'Take 10 when directing residents of the protected town.'])
  expect(grant('Knight', 4, { specialization: 'Grapple' }, prior).features[0].option).toBe('Grapple')
})

test('skill choices require distinct class specialties (Fallout pp. 23, 25–26, 29–30, 37)', () => {
  for (const [name, level] of [['Master Tech', 5], ['Scribe', 4]]) {
    const choice = grant(name, level).choices[0]
    expect(choice.count).toBe(5)
    expect(choice.options).toContain('Repair')
    expect(choice.options).not.toContain('Jump')
    expect(grant(name, level, { skill: Array(5).fill('Repair') }).errors).toHaveLength(1)
  }
  expect(grant('Knight', 5, { skill: 'Repair' }).features[0].option).toBe('Repair')
  expect(grant('Old Ass Ghoul', 8, { performSkill: 'Repair' }).errors).toHaveLength(1)
})

test('campaign corrections and upgrades use the published text and class-specific replacement IDs', () => {
  const fear = grant('Raider Ringleader', 8)
  expect(fear.replaces).toEqual(['fallout.rule.raider-ringleader-level-5'])
  expect(fear.features[0].details.at(-1)[1]).toContain('FALLOUT-31')
  expect(grant('Shaman', 5).features[0].details.at(-1)[1]).toContain('FALLOUT-32')
  expect(grant('Peacekeeper', 10).replaces).toEqual(['fallout.rule.peacekeeper-level-7'])
  expect(grant('Commander', 10).choices[0].options).toHaveLength(7)
})

test('Enclave Intelligence Boost needs a legal d4 result and adds native literacy only once (Fallout p. 45, FALLOUT-34)', () => {
  const name = 'Enclave Enhanced Deathclaw'
  expect(grant(name, 1, { intelligenceRoll: '5' }).errors).toHaveLength(1)
  const boost = grant(name, 1, { intelligenceRoll: '3' })
  expect(boost).toMatchObject({ intelligenceGain: 4, nativeLiteracy: true, languages: [{ name: 'Deathclaw', literate: true }] })
  expect(grant(name, 1, { intelligenceRoll: '1' }, { ...sheet, languages: boost.languages }).languages).toEqual([])
})

test('Knight applies only a qualified training feat through level-up (Fallout p. 23)', () => {
  const base = { ...sheet, xp: 6000, classes: [{ name: 'Strong', levels: 3 }],
    skills: [{ name: 'Knowledge (tactics)', ranks: 3 }, { name: 'Knowledge (technology)', ranks: 3 }] }
  const draft = { classId: 'fallout.class.knight', increase: 'STR', hpRoll: 3, profession: 2,
    purchases: { 'core.skill.repair': 5 }, features: { trainingFeat: 'Brawl' } }
  expect(levelUp(base, catalog, { ...draft, features: {} }).character).toBeNull()
  const result = levelUp(base, catalog, draft)
  expect(result.errors).toEqual([])
  expect(result.character.feats.at(-1).id).toBe('core.feat.brawl')
  expect(result.character.specialAbilities.at(-1)).toMatchObject({ name: 'Weapons Training', option: 'Brawl' })
})

test('Enclave promotion applies INT before training and preserves existing languages (Fallout p. 45)', () => {
  const base = { ...sheet, species: 'Deathclaw', xp: 45000, level: 6, classes: [{ name: 'Strong', levels: 6 }],
    languages: [{ name: 'Deathclaw', literate: false }, { name: 'English', literate: false }] }
  const draft = { classId: 'fallout.class.enclave-enhanced-deathclaw', hpRoll: 3, profession: 2,
    purchases: { 'core.skill.climb': 8 }, features: { intelligenceRoll: '3' } }
  const result = levelUp(base, progressionCatalog(base, listCampaignRules()), draft)
  expect(result.errors).toEqual([])
  expect(result.budget).toBe(8)
  expect(result.character.abilities.find(a => a.key === 'INT')).toMatchObject({ score: 18, mod: '+4' })
  expect(result.character.languages).toEqual([{ name: 'Deathclaw', literate: true }, { name: 'English', literate: false }])
  expect(base.languages[0].literate).toBe(false)
})

test('Enclave purchases spoken and written languages independently (FALLOUT-34, Core pp. 71, 74)', () => {
  const base = { ...sheet, species: 'Deathclaw', xp: 45000, level: 6, classes: [{ name: 'Strong', levels: 6 }],
    languages: [{ name: 'Deathclaw', literate: false }] }
  const options = progressionCatalog(base, listCampaignRules())
  const draft = { classId: 'fallout.class.enclave-enhanced-deathclaw', hpRoll: 3, profession: 2,
    purchases: { 'core.skill.climb': 4, 'core.skill.jump': 2, 'core.skill.speak-language': 1, 'core.skill.read-write-language': 1 },
    features: { intelligenceRoll: '3', 'core.skill.speak-language-0': 'English' } }
  const pending = levelUp(base, options, draft)
  expect(pending.character).toBeNull()
  expect(pending.errors).toEqual(['Choose a new language for Read/Write Language.'])
  const finish = writing => levelUp(base, options, { ...draft, features: {
    ...draft.features, 'core.skill.read-write-language-0': writing,
  } })
  expect(finish('Deathclaw').character).toBeNull()
  const both = finish('English')
  expect(both.errors).toEqual([])
  expect(both.character.languages).toEqual([
    { name: 'Deathclaw', literate: true }, { name: 'English', spoken: true, literate: true, trained: true },
  ])
  expect(finish('Spanish').character.languages.slice(1)).toEqual([
    { name: 'English', spoken: true, literate: false, trained: true }, { name: 'Spanish', spoken: false, literate: true, trained: true },
  ])
})
