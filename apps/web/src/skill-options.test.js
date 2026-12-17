import { expect, test } from 'vitest'
import { buildCharacter, creationContext, initialDraft, startingChoiceProblems } from './character-creation.js'
import { skillOptions } from './skill-options.js'

const base = {
  ...initialDraft, background: 'Wastelander', age: '25', className: 'Strong', talent: 'Extreme Effort',
  method: 'rolled', rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
  occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'], occupationFeat: 'Brawl',
}

function preview(changes = {}) {
  const draft = { ...base, ...changes }
  const context = creationContext(draft)
  const { options, featWarnings } = skillOptions(draft, context)
  return { draft, context, options, featWarnings, row: name => options.find(item => item.name === name) }
}

// Core Rulebook PDF pp. 33–35 and 43–45. Occupation overlap adds competence,
// and a half rank buys progress without adding to the current check modifier.
test('allocation details separate costs, whole ranks, modifiers and occupation overlap', () => {
  const { row, context, draft } = preview({ ranks: { 'core.skill.balance': 0.5, 'core.skill.climb': 4 } })
  expect(context.skillSpent).toBe(5)
  expect(row('Balance')).toMatchObject({ cost: 2, limit: 2, assigned: true, invalid: false, searchTerms: ['DEX', 'Dexterity'] })
  expect(Object.fromEntries(row('Balance').details)['Check before equipment']).toContain('+1 · Ranks +0')
  expect(row('Climb')).toMatchObject({ cost: 1, limit: 4, occupationBonus: 1, grantedRanks: 0 })
  const climb = Object.fromEntries(row('Climb').details)
  expect(climb['Check before equipment']).toBe('+6 · Ranks +4 · STR modifier +1 · Occupation competence bonus +1')
  expect(climb['Permanent class skill']).toBe('Military · Strong Hero')
  expect(row('Climb').source).toContain('Core Rulebook')
  expect(row('Demolitions')).toMatchObject({ cost: 1, occupationBonus: 0, assigned: false })
  expect(buildCharacter(draft, context).skills.find(skill => skill.name === 'Balance').ranks).toBe(0.5)
  expect(preview().row('Climb').assigned).toBe(true)
})

test('a half rank is saved without previewing a trained Tumble check (Core pp. 45–49, 76)', () => {
  const { row, context, draft } = preview({ ranks: { 'core.skill.tumble': 0.5 } })
  expect(row('Tumble')).toMatchObject({ assigned: true, invalid: false })
  expect(Object.fromEntries(row('Tumble').details)['Check before equipment']).toBeUndefined()
  expect(buildCharacter(draft, context).skills.find(skill => skill.name === 'Tumble').ranks).toBe(0.5)
  const trained = preview({ ranks: { 'core.skill.tumble': 1 } }).row('Tumble')
  expect(Object.fromEntries(trained.details)['Check before equipment']).toContain('Ranks +1')
})

// Fallout d20 Rules PDF pp. 11–13. Keep all three granted Survival ranks
// even when the class only permits two ordinary cross-class ranks.
test('grants consume purchase capacity and never spend points or cause a false error', () => {
  const { row, context } = preview()
  expect(row('Survival')).toMatchObject({ grantedRanks: 3, cap: 2, limit: 0, assigned: true, invalid: false })
  expect(row('Survival').summary).toContain('3 granted by Wastelander')
  expect(context.skillSpent).toBe(0)
  const smart = preview({ className: 'Smart', background: 'Reaver', reaverSkill: 'Repair',
    talent: 'Savant', talentOption: 'Repair', ranks: { 'core.skill.repair': 1 } })
  expect(smart.row('Repair')).toMatchObject({ limit: 1, grantedRanks: 3, invalid: false })
  expect(Object.fromEntries(smart.row('Repair').details)['Check before equipment']).toContain('Savant +1')
  expect(smart.context.skillSpent).toBe(1)
})

test('the editor and wizard agree on invalid class fractions, over-cap purchases and unavailable ranks', () => {
  for (const [id, name, value] of [['climb', 'Climb', 0.5], ['balance', 'Balance', 2.5], ['survival', 'Survival', 0.5]]) {
    const { draft, context, row } = preview({ ranks: { ['core.skill.' + id]: value } })
    expect(row(name)).toMatchObject({ invalid: true, assigned: true, ranks: value })
    expect(startingChoiceProblems(draft, context).skills).toContain(name)
  }
  const changed = preview({ background: 'Vault Dweller', ranks: { 'core.skill.demolitions': 4 } })
  expect(changed.row('Demolitions')).toBeUndefined()
  expect(changed.context.unavailableRanks).toContainEqual(expect.objectContaining({ name: 'Demolitions', ranks: 4 }))
})

// Core Rulebook PDF p. 89. Surgery requires four Treat Injury ranks.
test('selected feat prerequisites follow staged purchases, including impossible and unavailable requirements', () => {
  const setup = { className: 'Dedicated', talent: 'Healing Knack', featOne: 'Surgery', featTwo: 'Alertness' }
  const before = preview({ ...setup, ranks: { 'core.skill.treat-injury': 3 } })
  expect(before.row('Treat Injury').needsRanks).toBe(true)
  expect(before.featWarnings).toEqual(['Surgery requires 4 Treat Injury ranks · 3 now · 1 more rank needed'])
  const after = preview({ ...setup, ranks: { 'core.skill.treat-injury': 4 } })
  expect(after.row('Treat Injury').requirements).toContain('rank requirement met')
  expect(after.featWarnings).toEqual([])
  expect(startingChoiceProblems(after.draft, after.context).feats).toBe('')
  expect(before.draft.ranks['core.skill.treat-injury']).toBe(3)
  const blocked = preview({ featOne: 'Surgery', featTwo: 'Aircraft Operation', ranks: { 'core.skill.treat-injury': 4 } })
  expect(blocked.row('Treat Injury').requirements).toContain('above the current cap')
  expect(blocked.featWarnings).toContainEqual(expect.stringMatching(/Aircraft Operation.*unavailable/))
})
