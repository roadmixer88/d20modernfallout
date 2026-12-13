import { expect, test } from 'vitest'
import { startingOccupations } from '../../../packages/compendium/character-creation.js'
import { buildCharacter, creationContext, initialDraft, startingChoiceProblems, stepProblem } from './character-creation.js'

const base = {
  ...initialDraft, className: 'Strong', talent: 'Extreme Effort', age: '25', groundTransport: true,
  buy: { ...initialDraft.buy, STR: 14 }, wealthRoll: '5',
}
const military = { occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'], occupationFeat: 'Brawl' }

function create(changes = {}) {
  const draft = { ...base, ...changes }
  const context = creationContext(draft)
  return { ...context, problem: stepProblem(3, draft, context),
    choices: startingChoiceProblems(draft, context), saved: buildCharacter(draft, context) }
}
const option = (name, changes) => create(changes).occupationOptions.find(row => row.name === name)

// Core PDF pp. 33–35, Future PDF pp. 9–10.
test('all 24 campaign occupations use their actual skills, feats, sources and level-one bonuses', () => {
  const { occupationOptions } = create()
  expect(new Set(occupationOptions.map(row => row.id)).size).toBe(24)
  for (const record of startingOccupations) {
    const row = occupationOptions.find(item => item.id === record.id)
    expect(row).toMatchObject({ name: record.name, status: 'available', requirements: record.prerequisite,
      skillCount: record.skillCount, featCount: record.featCount, wealth: record.wealth, reputation: record.reputation })
    expect(row.source).toContain(record.sourcePdf)
    expect(row.source).toContain('PDF ' + record.source.pdfPages.join(', '))
    expect(row.searchTerms).toEqual(expect.arrayContaining([...row.skills, ...row.feats]))
    const result = create({ occupation: row.name, occupationSkills: row.skills.slice(0, row.skillCount),
      occupationFeat: row.feats[0] ?? '' })
    expect(result.problem).toBe('')
    expect(result.saved.occupation).toBe(row.name)
    expect(result.stats.wealth).toBe(5 + row.wealth)
    expect(result.stats.reputation).toBe(result.heroClass.reputation + row.reputation)
    expect(result.activeOccupationFeat).toBe(row.feats[0] ?? '')
  }
})

test('missing age, known age and adjusted Athlete scores are distinct gates', () => {
  expect(option('Doctor', { age: '' })).toMatchObject({ status: 'review', reason: expect.stringContaining('Enter age') })
  expect(option('Doctor', { age: '24' })).toMatchObject({ status: 'blocked', reason: expect.stringContaining('25') })
  expect(option('Athlete', { age: '' }).status).toBe('available')
  const buy = { ...base.buy, STR: 12, DEX: 12 }
  expect(option('Athlete', { buy }).status).toBe('blocked')
  expect(option('Athlete', { buy, traits: ['Small Frame'] }).status).toBe('available')
  expect(option('Transporter', { groundTransport: false }).reason).toContain('ground transport')
  expect(option('Transporter', { background: 'Wastelander' }).reason).toContain('Vehicle Expert')
  expect(option('Transporter').feats).toEqual(['Vehicle Expert'])
})

// Fallout PDF pp. 6–14. Only a Human keeps background restrictions.
test('origins block occupations and unavailable prerequisites without hiding the reasons', () => {
  for (const background of ['Beastlord', 'Tribal']) {
    const result = create({ background })
    expect(result.occupations.map(o => o.name)).toEqual(['Religious', 'Rural'])
    expect(result.occupationOptions.find(o => o.name === 'Military').reason).toContain(background)
  }
  expect(option('Military', { background: 'Paramilitary' }).feats).not.toContain('Personal Firearms Proficiency')
  expect(option('Military', { species: 'Ghoul', background: 'Paramilitary' }).feats).toContain('Personal Firearms Proficiency')
  const deathclaw = create({ ...military, species: 'Deathclaw' })
  expect(deathclaw.occupationOptions).toEqual([])
  expect(deathclaw.problem).toBe('')
  expect(deathclaw.saved.occupation).toBe('')
  expect(deathclaw.activeOccupationSkills).toEqual([])
  expect(deathclaw.activeOccupationFeat).toBe('')
})

test('occupation changes retain only eligible grants while preserving purchased ranks for correction', () => {
  const old = create(military)
  expect(old.activeOccupationSkills).toEqual(military.occupationSkills)
  expect(old.saved.skillModifiers['core.skill.climb']).toEqual([{ source: 'Occupation competence bonus', amount: 1 }])
  const changed = create({ ...military, occupation: 'Blue Collar',
    occupationSkills: ['Climb', 'Demolitions', 'Repair', 'Handle Animal'] })
  expect(changed.problem).toBe('')
  expect(changed.activeOccupationFeat).toBe('')
  expect(changed.saved.feats.some(f => f.name === 'Brawl')).toBe(false)
  expect(changed.saved.skills.some(skill => skill.name === 'Demolitions')).toBe(false)
  const stale = create({ ...military, age: '17', ranks: { 'core.skill.demolitions': 4 } })
  expect(stale.saved.occupation).toBe('')
  expect(stale.saved.skillModifiers).toEqual({})
  expect(stale.saved.skills).toMatchObject([{ name: 'Demolitions', ranks: 4, classContext: 'Cross-class' }])
  expect(stale.choices.skills).toContain('Demolitions')
  expect(stale.stats.wealth).toBe(5)
})

test('duplicate and excess skills cannot satisfy the count or grant extra benefits', () => {
  expect(create({ ...military, occupationSkills: ['Climb', 'Climb'] }).problem).toContain('distinct')
  expect(create({ ...military, occupationSkills: ['Climb', 'Climb', 'Demolitions'] }).problem).toContain('distinct')
  const excess = create({ occupation: 'Outcast', occupationFeat: 'Toughness', occupationSkills: ['Hide', 'Survival'] })
  expect(excess.activeOccupationSkills).toEqual(['Hide', 'Survival'])
  expect(excess.problem).toContain('1 distinct')
  expect(excess.saved.skills).toEqual([])
})

test('the displayed options and active benefits agree for class prerequisites and Smarty Pants overlap', () => {
  const draft = { ...military, className: 'Smart', talent: 'Smarty Pants 1', talentOption: 'Climb',
    occupationFeat: 'Combat Martial Arts' }
  const smart = create(draft)
  expect(option('Military', draft).overlapSkills).toContain('Climb')
  expect(smart.saved.skillModifiers['core.skill.climb']).toEqual([{ source: 'Occupation competence bonus', amount: 1 }])
  expect(option('Military', draft).feats).not.toContain('Combat Martial Arts')
  expect(smart.activeOccupationFeat).toBe('')
  expect(smart.problem).toContain('eligible occupation feat')
  expect(create({ ...draft, className: 'Fast', talent: 'Evasion' }).activeOccupationFeat).toBe('Combat Martial Arts')
  const conflict = create({ ...military, featOne: 'Brawl', featTwo: 'Alertness' })
  expect(conflict.problem).toBe('')
  expect(conflict.choices.feats).toContain('Brawl')
})
