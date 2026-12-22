import { expect, test } from 'vitest'
import { basicClasses } from '../../../packages/compendium/character-creation.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { buildCharacter, creationContext, initialDraft, startingChoiceProblems } from './character-creation.js'

function setup(className, talent, changes = {}) {
  const draft = { ...initialDraft, className, talent, ...changes }
  const context = creationContext(draft)
  const errors = startingChoiceProblems(draft, context)
  return { ...context, problem: errors.talent ?? errors.talentOption ?? errors.membershipConfirmed ?? '', draft,
    build: () => buildCharacter(draft, context) }
}

test('each class offers its starting talents and blocks every higher tier', () => {
  for (const hero of basicClasses) {
    const { talentOptions } = setup(hero.name, '')
    const enabled = talentOptions.filter(option => ['available', 'conditional'].includes(option.status))
    expect(enabled.map(t => t.name).sort()).toEqual([...hero.talents].sort())
    expect(enabled.filter(t => t.id.startsWith('fallout.'))).toHaveLength(1)
    for (const item of talentOptions.filter(option => option.status === 'blocked')) {
      expect(setup(hero.name, item.name).problem).toBeTruthy()
    }
  }
  expect(setup('Strong', 'Evasion').problem).toBeTruthy()
  expect(setup('Dedicated', 'Hellfire and Brimstone 1', { membershipConfirmed: true }).problem).toBe('')
})

test('Smarty Pants grants permanent class costs, even with no ranks, without Skill Emphasis bonuses', () => {
  const smart = option => setup('Smart', 'Smarty Pants 1', { talentOption: option })
  expect(smart('').problem).toContain('Choose an eligible skill for Smarty Pants 1')
  expect(smart('Unknown').problem).toContain('eligible skill')
  const skill = smart('').talentSkills.find(s => s.classContext === 'Cross-class')
  const choice = smart(skill.name)
  expect(choice.problem).toBe('')
  expect(choice.purchases.find(s => s.id === skill.id)).toMatchObject({ cost: 1, cap: 4 })
  const saved = choice.build()
  expect(saved.skills.find(s => s.id === skill.id)).toMatchObject({ classContext: 'Class skill (Smarty Pants)', ranks: 0 })
  expect(saved.skillModifiers[skill.id]).toBeUndefined()
  expect(saved.talents[0].option).toBe(skill.name)
})

test('specializations and language training remain mandatory', () => {
  const charm = setup('Charismatic', 'Charm', { talentOption: 'Women' })
  expect(charm.build().talents[0]).toMatchObject({ name: 'Charm', option: 'Women' })
  expect(setup('Smart', 'Savant', { talentOption: 'Climb' }).problem).toBeTruthy()
  expect(setup('Smart', 'Savant', { talentOption: 'Search' }).build().skillModifiers['core.skill.search'][0].amount).toBe(1)
  expect(setup('Dedicated', 'Skill Emphasis', { talentOption: 'Search' }).build().skillModifiers['core.skill.search'][0].amount).toBe(3)
  const linguist = extra => setup('Smart', 'Linguist', { languageTraining: [
    { name: 'Spanish', spoken: false, literate: true }, { name: 'French', spoken: false, literate: true }, ...extra,
  ] })
  const incomplete = linguist([])
  expect(incomplete.problem).toBe('')
  expect(startingChoiceProblems(incomplete.draft, incomplete).skills).toContain('1 purchased Speak Language rank or 3 purchased Read/Write Language ranks')
  expect(linguist([{ name: 'German', spoken: false, literate: true }]).talentStatus).toBe('available')
  expect(setup('Smart', 'Linguist').talentStatus).toBe('conditional')
  expect(linguist([{ name: 'German', spoken: true, literate: false }]).talentStatus).toBe('available')
})

test('language training saves separate ranks, enforces caps and excludes free native abilities', () => {
  const languageTraining = [
    { name: 'Spanish', spoken: true, literate: true },
    { name: 'French', spoken: false, literate: true },
  ]
  const choice = setup('Smart', 'Savant', { talentOption: 'Repair', languageTraining, ranks: { 'core.skill.repair': 2 } })
  expect(choice.skillSpent).toBe(5)
  const saved = choice.build()
  expect(saved.languages).toMatchObject([
    { name: 'English', spoken: true, literate: true, native: true, trained: false },
    ...languageTraining,
  ])
  expect(saved.skills.find(row => row.name === 'Speak Language')).toMatchObject({ ranks: 1, purchasedRanks: 1 })
  expect(saved.skills.find(row => row.name === 'Read/Write Language')).toMatchObject({ ranks: 2, purchasedRanks: 2 })
  const excess = setup('Smart', 'Linguist', { languageTraining: ['A', 'B', 'C', 'D', 'E'].map(name => ({ name, spoken: true })) })
  expect(startingChoiceProblems(excess.draft, excess).skills).toContain('Speak Language exceeds')
  const locked = setup('Fast', 'Evasion', { species: 'Deathclaw', languageTraining })
  expect(locked.skillSpent).toBe(0)
  expect(locked.training.languages).toMatchObject([{ name: 'Deathclaw', spoken: true, literate: false }])
})

test('Fallout bonuses apply only to their intended starting values', () => {
  const strong = setup('Strong', 'Extreme Effort').stats
  const bully = setup('Strong', 'Big Bully 1', { buy: { ...initialDraft.buy, INT: 6 } }).stats
  expect(bully.scores.STR).toBe(strong.scores.STR)
  expect(bully.melee).toBe(strong.melee + 1)
  expect(bully.grapple).toBe(strong.grapple + 1)
  expect(setup('Tough', 'Tough SOB 1').stats.hp).toBe(setup('Tough', 'Robust').stats.hp - 1)
  const saved = setup('Charismatic', 'Wheel and Deal 1').build()
  const barter = characterSkills(saved).find(skill => skill.name === 'Barter')
  expect(saved.skillModifiers[barter.id]).toContainEqual({ source: 'Wheel and Deal 1', amount: 1 })
})
