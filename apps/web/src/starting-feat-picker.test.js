import { expect, test } from 'vitest'
import { startingFeats } from '../../../packages/compendium/character-creation.js'
import { startingFeatOption, startingFeatProblem } from '../../../packages/rules/starting-feats.js'
import { creationContext, initialDraft, occupationFeatOptions, stepProblem } from './character-creation.js'

function rules(changes = {}, excludeIndex) {
  const draft = { ...initialDraft, className: 'Strong', talent: 'Extreme Effort',
    buy: { ...initialDraft.buy, STR: 14 }, ...changes }
  const context = creationContext(draft)
  return {
    feats: context.feats, occupation: context.occupation?.name, featAllowed: context.featAllowed,
    slotCount: context.extraFeat ? 3 : 2, excludeIndex,
    character: { species: draft.species, className: draft.className, stats: context.stats, purchases: context.purchases },
  }
}

test('occupation choices apply origin and class rules and allow later conflicts to be fixed', () => {
  const draft = { ...initialDraft, age: '25', occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'],
    className: 'Smart', talent: 'Savant', occupationFeat: 'Combat Martial Arts' }
  const list = changes => {
    const next = { ...draft, ...changes }
    return occupationFeatOptions(next, creationContext(next))
  }
  const martial = changes => list(changes).find(f => f.name === draft.occupationFeat)
  expect(martial({}).status).toBe('blocked')
  expect(stepProblem(3, draft, creationContext(draft))).toContain('eligible occupation feat')
  expect(martial({ className: 'Fast' }).status).toBe('available')
  expect(list({ background: 'Paramilitary' }).map(f => f.name)).not.toContain('Personal Firearms Proficiency')
  expect(list({ featOne: 'Brawl' }).find(f => f.name === 'Brawl').status).toBe('conditional')
})

test('the picker uses only the starting catalog and corrected campaign benefits', () => {
  const options = rules({ className: 'Fast', talent: 'Evasion' })
  const rows = startingFeats.map(f => startingFeatOption(f.name, options))
  expect(new Set(rows.map(row => row.id)).size).toBe(155)
  expect(rows.every(row => row.source.includes('PDF') && row.benefit && row.requirements)).toBe(true)
  expect(startingFeatOption('Wild Talent', options)).toBeUndefined()
  expect(startingFeatOption('Expert Scrounger', options)).toBeUndefined()
  expect(startingFeatOption('Combat Martial Arts', options)).toMatchObject({
    status: 'available', benefit: expect.stringContaining('Fast Hero'), source: expect.stringContaining('CORE-13'),
  })
})

test('a staged prerequisite chain is validated on completion in either slot order', () => {
  expect(startingFeatOption('Cleave', rules())).toMatchObject({
    status: 'conditional', canApply: true, reason: expect.stringContaining('Power Attack'),
  })
  expect(startingFeatProblem(rules({ featOne: 'Cleave' }))).toContain('Power Attack')
  const pair = rules({ featOne: 'Cleave', featTwo: 'Power Attack' })
  expect(startingFeatProblem(pair)).toBe('')
  expect(startingFeatOption('Cleave', { ...pair, excludeIndex: 1 }).status).toBe('available')
  expect(startingFeatOption('Cleave', { ...pair, excludeIndex: 2 }).status).toBe('owned')
  expect(startingFeatOption('Great Cleave', rules()).status).toBe('blocked')
  expect(startingFeatOption('Cleave', rules({ buy: initialDraft.buy })).canApply).toBe(false)
  expect(startingFeatOption('Windfall', rules({ background: 'Wastelander' })).canApply).toBe(false)
  const armor = 'Armor Proficiency (heavy)'
  expect(startingFeatOption(armor, rules({ featTwo: 'Armor Proficiency (light)' })).status).toBe('blocked')
  expect(startingFeatOption(armor, { ...rules(), slotCount: 3 }).status).toBe('conditional')
})

test('attainable skill ranks can be bought later while cross-class limits block impossible choices', () => {
  const options = rules({ className: 'Dedicated', talent: 'Empathy' })
  expect(startingFeatOption('Surgery', options)).toMatchObject({ status: 'conditional', canApply: true })
  options.character.purchases.find(skill => skill.name === 'Treat Injury').ranks = 4
  expect(startingFeatOption('Surgery', options).status).toBe('available')
  expect(startingFeatOption('Surgery', rules()).status).toBe('blocked')
})

test('Apply requires complete, distinct and eligible specializations across all slots', () => {
  const first = 'Builder (Craft Chemical, Craft Electronic)'
  const options = rules({ featOne: first })
  expect(startingFeatOption('Builder', options).details.parameter.options).not.toContain('Craft Chemical')
  expect(startingFeatOption(first, options).canApply).toBe(false)
  expect(startingFeatOption(first, { ...options, excludeIndex: 1 }).canApply).toBe(true)
  expect(startingFeatOption('Builder (Craft Mechanical)', options).canApply).toBe(false)
  expect(startingFeatOption('Builder (Craft Mechanical, Craft Mechanical)', options).canApply).toBe(false)
  expect(startingFeatOption('Builder (Craft Mechanical, Craft Structural)', options).canApply).toBe(true)
  expect(startingFeatOption('Toughness', rules({ featOne: 'Toughness' })).canApply).toBe(true)
})
