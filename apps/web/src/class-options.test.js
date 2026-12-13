import { expect, test } from 'vitest'
import { basicClasses } from '../../../packages/compendium/character-creation.js'
import { creationContext, initialDraft, stepProblem } from './character-creation.js'
import { classChange, classOptions } from './class-options.js'

const sheet = {
  ...initialDraft, background: 'Wastelander', age: '25', className: 'Strong', talent: 'Extreme Effort',
  buy: { STR: 16, DEX: 12, CON: 14, INT: 14, WIS: 10, CHA: 10 },
  occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'], occupationFeat: 'Combat Martial Arts',
  ranks: { 'core.skill.jump': 4 }, featOne: 'Power Attack', featTwo: 'Cleave',
}
const byClass = (draft, name) => classOptions(draft).find(option => option.className === name)
const change = (draft, name) => classChange(draft, creationContext(draft), byClass(draft, name))

test('all six level-one options use the wizard baseline, class sources and searchable starting choices', () => {
  const options = classOptions(sheet)
  expect(options).toHaveLength(6)
  for (const hero of basicClasses) {
    const option = options.find(row => row.id === hero.id)
    expect(option.status).toBe('available')
    expect(option.name).toBe(hero.name + ' Hero')
    expect(option.stats).toEqual(creationContext({ ...sheet, className: hero.name, talent: '' }).stats)
    expect(option.searchTerms).toEqual(expect.arrayContaining([
      option.keyAbility, option.abilityName, ...option.skills, ...hero.talents, ...option.trees,
    ]))
    expect(option.source).toContain(hero.sourcePdf)
    expect(option.source).toContain('Fallout d20 Rules.pdf')
    expect(option.source).toContain(hero.source.pdfPages.join(', '))
  }
  const strong = options[0]
  expect(strong.stats).toMatchObject({ maxHP: 10, skillPoints: 20, defense: 12, bab: 1 })
  expect(strong.skills).toContain('Climb')
  expect(strong.skills).not.toContain('Demolitions')
  expect(strong.talents).toContain('Big Bully 1')
  expect(strong.talents).not.toContain('Improved Extreme Effort')
  expect(options.find(row => row.keyAbility === 'INT').conditionalTalents).toContain('Linguist')
})

test('species Hit Dice and origin restrictions apply even without a class choice', () => {
  const deathclaw = classOptions({ ...initialDraft, species: 'Deathclaw' })
  expect(deathclaw.every(option => option.stats.hitDie === 10)).toBe(true)
  expect(byClass(initialDraft, 'Smart').skills).toContain('Computer Use')
  expect(byClass(sheet, 'Smart').skills).not.toContain('Computer Use')
  expect(change(initialDraft, 'Strong').warnings).toEqual([])
})

test('same-class application leaves talent and specialization intact and all rows omit talent effects', () => {
  const draft = { ...sheet, className: 'Smart', talent: 'Smarty Pants 1', talentOption: 'Jump' }
  expect(change(draft, 'Smart')).toEqual({ patch: {}, warnings: [] })
  expect(byClass(draft, 'Smart').skills).not.toContain('Jump')
  const robust = { ...sheet, className: 'Tough', talent: 'Robust' }
  expect(byClass(robust, 'Tough').stats.maxHP).toBe(creationContext(robust).stats.maxHP - 1)
  const dedicated = { ...sheet, className: 'Dedicated', talent: 'Hellfire and Brimstone 1', membershipConfirmed: true }
  expect(change(dedicated, 'Dedicated').patch).toEqual({})
  expect(change(dedicated, 'Fast').warnings.join(' ')).toContain('membership confirmation')
  expect(byClass(dedicated, 'Dedicated').conditionalTalents).toContain('Hellfire and Brimstone 1')
})

test('a class switch reports affected purchases, occupation overlap and class-dependent feat eligibility', () => {
  const original = structuredClone(sheet)
  const { patch, warnings } = change(sheet, 'Smart')
  expect(patch).toEqual({ className: 'Smart', talent: '', talentOption: '', membershipConfirmed: false })
  const lines = warnings.join(' ')
  expect(lines).toContain('Extreme Effort')
  expect(lines).toContain('Lose +1 occupation bonus · Climb')
  expect(lines).toContain('Gain +1 occupation bonus · Demolitions')
  expect(lines).toContain('Rank cost 1 → 2, cap 4 → 2 · Jump')
  expect(lines).toContain('Combat Martial Arts')
  expect(lines).toContain('8 of 44')
  const proposed = { ...sheet, ...patch }
  const next = creationContext(proposed)
  expect(stepProblem(2, proposed, next)).toContain('starting talents')
  expect(stepProblem(3, proposed, next)).toContain('eligible occupation feat')
  expect(next.purchases.find(skill => skill.name === 'Jump').ranks).toBe(4)
  expect(next.feats).toContainEqual(['Cleave', 'Starting feat'])
  expect(change(sheet, 'Fast').warnings.join(' ')).not.toContain('Combat Martial Arts')
  expect(sheet).toEqual(original)
})

test('both unmet and still-attainable starting prerequisites appear in the impact list', () => {
  const draft = { ...sheet, occupationFeat: 'Brawl', featOne: 'Combat Martial Arts', featTwo: 'Surgery' }
  const { warnings } = change(draft, 'Dedicated')
  expect(warnings.join(' ')).toContain('Combat Martial Arts')
  expect(warnings.join(' ')).toContain('Surgery')
  expect(warnings.join(' ')).toContain('treat injury ranks')
  const met = change({ ...draft, ranks: { 'core.skill.treat-injury': 4 } }, 'Dedicated')
  expect(met.warnings.join(' ')).not.toContain('Surgery')
})
