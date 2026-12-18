import { expect, test } from 'vitest'
import { levelBenefits, progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { attackSequence, previewLevel, progressionState, recordExperience } from '../../../packages/rules/advancement.js'
import { sampleCharacter } from './sample.js'

const rules = listCampaignRules()
function preview(character, name, increase) {
  const catalog = progressionCatalog(character, rules)
  const state = progressionState(character, catalog)
  const option = state.options.find(o => o.hero.name === name)
  return { state, result: previewLevel(character, catalog, state, option, increase) }
}

// Core PDF pp. 19, 40–42. Rowan's recorded save totals include additional modifiers.
test('advancing one class replaces its cumulative row and keeps recorded totals intact', () => {
  const before = structuredClone(sampleCharacter)
  expect(recordExperience({ ...sampleCharacter, xp: 5000 }, progressionCatalog(sampleCharacter), 6000, true))
    .toEqual({ xp: 9999, capped: true })
  const { state, result } = preview(sampleCharacter, 'Strong')
  expect(state).toMatchObject({ level: 3, threshold: 6000, remaining: null,
    current: { attack: 2, fortitude: 2, reflex: 0, will: 1, defense: 2, reputation: 1 },
    next: { classSkillMaxRanks: 7, crossClassSkillMaxRanks: 3.5, abilityIncreaseNumber: 1 },
  })
  expect(result).toMatchObject({ levels: 3, skillPoints: 5, actionPoints: 7, feature: 'talent',
    hp: { min: 2, max: 9 }, projected: { attack: 3, fortitude: 2, reflex: 1, will: 2, defense: 2, reputation: 1 },
  })
  expect(preview(sampleCharacter, 'Dedicated').result).toMatchObject({ levels: 1, skillPoints: 7, hp: { min: 2, max: 7 } })
  expect(sampleCharacter).toEqual(before)
})

test('uses ECL for XP only and observes the Deathclaw Hit Die and real-level feat timing', () => {
  // Core Table 1-2. Index benefits by actual level, independently of the XP adjustment.
  expect(levelBenefits).toHaveLength(20)
  for (let level = 1; level <= 20; level++) {
    expect(levelBenefits[level - 1]).toMatchObject({
      level, xp: 500 * level * (level - 1), classSkillMaxRanks: level + 3, crossClassSkillMaxRanks: (level + 3) / 2,
      featNumbers: level === 1 ? [1, 2] : level % 3 === 0 ? [2 + level / 3] : [],
      abilityIncreaseNumber: level % 4 === 0 ? level / 4 : null,
    })
  }
  const mutant = { ...sampleCharacter, species: 'Super Mutant', level: 2, xp: 10000, classes: [{ name: 'Strong', levels: 2 }] }
  expect(preview(mutant, 'Strong').state).toMatchObject({ effective: 4, threshold: 10000, remaining: 0,
    next: { level: 3, featNumbers: [3], classSkillMaxRanks: 6, crossClassSkillMaxRanks: 3 } })
  const character = { ...sampleCharacter, level: 1, species: 'Deathclaw', xp: 0, classes: [{ name: 'Strong', levels: 1 }] }
  const { state, result } = preview(character, 'Smart')
  expect(state).toMatchObject({ effective: 4, threshold: 10000, remaining: 10000,
    next: { level: 2, classSkillMaxRanks: 5, crossClassSkillMaxRanks: 2.5, featNumbers: [] } })
  expect(result).toMatchObject({ actionPoints: 6, hp: { hitDie: '1d10', min: 2, max: 11 } })
  const second = { ...character, level: 2, classes: [{ name: 'Strong', levels: 2 }] }
  expect(preview(second, 'Strong').state.next.featNumbers).toHaveLength(1)
})

test('applies retroactive CON, INT skill change and held Tough talent only to the preview', () => {
  const character = { ...sampleCharacter, talents: [{ name: 'Robust' }], classes: [{ name: 'Tough', levels: 3 }],
    abilities: sampleCharacter.abilities.map(a => ({ ...a, score: 13 })) }
  expect(preview(character, 'Tough', 'CON').result.hp).toMatchObject({ min: 7, max: 16, retroactive: 3, robust: 1 })
  expect(preview(character, 'Strong', 'INT').result).toMatchObject({ skillPoints: 5, hp: { robust: 0, retroactive: 0 } })
  expect(preview({ ...character, species: 'Human' }, 'Swindler').result.skillPoints)
    .toBe(preview({ ...character, species: 'Ghoul' }, 'Swindler').result.skillPoints + 1)
})

test('observes CORE-02, class limits, iterative attacks, inconsistent saves and the end of Table 1-2', () => {
  const fast = { ...sampleCharacter, level: 6, classes: [{ name: 'Fast', levels: 6 }] }
  expect(preview(fast, 'Fast').result.projected.defense).toBe(6)
  const capped = { ...fast, level: 10, classes: [{ name: 'Fast', levels: 10 }] }
  expect(preview(capped, 'Strong').state.options.some(o => o.hero.name === 'Fast')).toBe(false)
  expect(attackSequence(5)).toEqual([5])
  expect(attackSequence(16)).toEqual([16, 11, 6, 1])
  for (const character of [{ ...fast, effectiveLevel: 20 }, { ...fast, level: 7 },
    { ...fast, species: 'Deathclaw', effectiveLevel: 6 },
    { ...fast, classes: [{ name: 'Unknown', levels: 6 }] }]) {
    expect(progressionState(character, progressionCatalog(character)).options).toEqual([])
  }
})

test('counts repeated Swift Learner selections and distinguishes unknown species from nonhuman', () => {
  const character = { ...sampleCharacter, feats: [{ name: 'Swift Learner', details: [['Source', 'Starting feat, Starting feat']] }],
    abilities: sampleCharacter.abilities.map(a => a.key === 'INT' ? { ...a, score: 16 } : a) }
  expect(preview(character, 'Strong').result.skillPoints).toBe(8)
  expect(preview(sampleCharacter, 'Ambassador').result).toMatchObject({
    skillPoints: null, skillRates: { human: 7, other: 6 },
  })
})

test('all published class rows resolve to numeric contributions with complete preview data', () => {
  const catalog = progressionCatalog(sampleCharacter, rules)
  expect(catalog.classes).toHaveLength(52)
  let checked = 0
  for (const hero of catalog.classes) {
    if (!hero.basic) expect(hero.advancement.requirements, hero.name).toBeTruthy()
    for (const { level } of hero.progression.rows) {
      const character = { ...sampleCharacter, level, classes: [{ name: hero.name, levels: level }] }
      const state = progressionState(character, catalog)
      expect(state.issue, hero.name).toBeUndefined()
      expect(Object.values(state.current).every(Number.isInteger)).toBe(true)
      checked++
    }
    const { result } = preview({ ...sampleCharacter, species: 'Human' }, hero.name)
    expect(result.skillPoints, hero.name).toBeGreaterThan(0)
    expect(result.actionPoints, hero.name).toBeGreaterThan(0)
    expect(result.hp.min, hero.name).toBeGreaterThan(0)
  }
  expect(checked).toBe(490)
})
