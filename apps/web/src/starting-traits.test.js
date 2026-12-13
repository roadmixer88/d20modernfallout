import { expect, test } from 'vitest'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { buildCharacter, creationContext, initialDraft, startingChoiceProblems } from './character-creation.js'
import { skillTotals } from './skill-totals.js'

const base = {
  ...initialDraft, className: 'Strong', talent: 'Extreme Effort', mutantIntelligence: '12',
  featOne: 'Alertness', featTwo: 'Improved Initiative', techWizardSkill: 'Disable Device',
}

function create(changes) {
  const draft = { ...base, ...changes }
  const context = creationContext(draft)
  return { ...context, problems: startingChoiceProblems(draft, context), saved: buildCharacter(draft, context) }
}

// Fallout d20 Rules, PDF pp. 14–16. The robot traits are NPC-only.
test('all twenty starting traits share campaign descriptions, citations and restrictions', () => {
  const rules = listCampaignRules()
  const { traitOptions } = create({})
  expect(new Set(traitOptions.map(option => option.id)).size).toBe(20)
  for (const option of traitOptions) {
    const record = rules.find(rule => rule.id === option.id)
    expect(option.benefit).toBe(record.description)
    expect(option.summary).toBeTruthy()
    expect(option.source).toContain('PDF ' + record.source.pdfPages.join(', '))
    for (const ruling of record.rulings) expect(option.source).toContain(ruling)
  }
})

test.each([['Human', 15], ['Ghoul', 17], ['Deathclaw', 17], ['Super Mutant', 16]])(
  '%s allows zero, one or two distinct eligible starting traits', (species, count) => {
    const { traitOptions } = create({ species })
    const allowed = traitOptions.filter(option => option.status === 'available').map(option => option.name)
    expect(allowed).toHaveLength(count)
    for (const blocked of traitOptions.filter(option => option.status === 'blocked')) {
      const result = create({ species, traits: [blocked.name] })
      expect(blocked.reason).toContain('Requires')
      expect(result.problems.traits).toContain(blocked.name)
      expect(result.saved.specialAbilities).toEqual([])
    }
    const choices = [[], ...allowed.flatMap((name, i) => [[name], ...allowed.slice(i + 1).map(other => [name, other])])]
    for (const traits of choices) {
      const result = create({ species, traits })
      expect(result.problems.traits).toBeUndefined()
      expect(result.activeTraits.map(t => t.name)).toEqual(traits)
      expect(result.saved.specialAbilities.map(t => t.name)).toEqual(traits)
    }
  },
)

test('duplicate and excess selections fail validation and never grant duplicate or hidden effects', () => {
  const duplicate = create({ traits: ['Small Frame', 'Small Frame'] })
  expect(duplicate.problems.traits).toContain('only once')
  expect(duplicate.stats.scores.DEX).toBe(base.buy.DEX + 1)
  expect(duplicate.saved.specialAbilities).toHaveLength(1)
  const excess = create({ traits: ['Small Frame', 'Kamikaze', 'Ham Fisted'] })
  expect(excess.problems.traits).toContain('two')
  expect(excess.saved.specialAbilities).toHaveLength(2)
  expect(excess.saved.feats.some(feat => feat.name === 'Brawl')).toBe(false)
})

test('only active, complete Good Natured exchanges reach Review and the character', () => {
  const goodNaturedFeat = 'Builder (Craft Chemical, Craft Electronic)'
  const selected = { traits: ['Good Natured'], goodNaturedFeat }
  const normal = create(selected)
  expect(normal.problems.traits).toBeUndefined()
  expect(normal.feats).toContainEqual([goodNaturedFeat, 'Good Natured'])
  expect(normal.saved.specialAbilities[0].option).toBe(goodNaturedFeat)
  for (const value of ['Builder', 'Builder (Craft Chemical)', 'Gearhead (unknown)', 'Alertness']) {
    const invalid = create({ ...selected, goodNaturedFeat: value })
    expect(invalid.problems.traits).toContain('Good Natured')
    expect(invalid.activeTraits[0].option).toBeUndefined()
  }
  const deathclaw = create({ ...selected, species: 'Deathclaw' })
  expect(deathclaw.problems.traits).toBeUndefined()
  expect(deathclaw.saved.specialAbilities[0].option).toBeUndefined()
  expect(deathclaw.feats.some(([, source]) => source === 'Good Natured')).toBe(false)
  expect(create({ goodNaturedFeat }).feats).toContainEqual(['Simple Weapons Proficiency', 'Class'])
})

test('Ham Fisted and Tech Wizard affect skill checks once, never ranks or invalid skill choices', () => {
  const draft = { traits: ['Ham Fisted', 'Tech Wizard'], techWizardSkill: 'Computer Use', ranks: { 'core.skill.computer-use': 2 } }
  const { saved } = create(draft)
  const skill = characterSkills(saved).find(item => item.name === 'Computer Use')
  expect(skillTotals(saved, skill).check.rollRows).toEqual([
    ['Ranks', 2], ['INT modifier', -1], ['Ham Fisted', -4], ['Tech Wizard', 2],
  ])
  expect(saved.skillModifiers['core.skill.craft-chemical']).toEqual([{ source: 'Ham Fisted', amount: -4 }])
  expect(saved.skillModifiers['core.skill.disable-device']).toEqual([{ source: 'Ham Fisted', amount: -4 }])
  expect(saved.feats.some(feat => feat.name === 'Brawl')).toBe(true)
  expect(create({ ...draft, featOne: 'Brawl' }).problems.feats).toContain('Brawl')
  const invalid = create({ ...draft, traits: ['Tech Wizard'], techWizardSkill: 'Climb' })
  expect(invalid.problems.traits).toContain('Tech Wizard')
  expect(invalid.saved.skillModifiers).toEqual({})
  expect(invalid.saved.specialAbilities[0].option).toBeUndefined()
})

test('Fear the Reaper only activates the extra feat while the trait and species qualify', () => {
  const draft = { species: 'Ghoul', traits: ['Fear the Reaper'], featThree: 'Toughness' }
  expect(create(draft).feats).toContainEqual(['Toughness', 'Starting feat'])
  expect(create({ ...draft, featThree: '' }).problems.feats).toContain('Fear the Reaper')
  for (const change of [{ traits: [] }, { species: 'Human' }]) {
    expect(create({ ...draft, ...change }).feats).not.toContainEqual(['Toughness', 'Starting feat'])
  }
})

test('Bruiser affects combat Strength without raising the permanent ability score', () => {
  const buy = { ...base.buy, STR: 13 }
  const before = create({ buy }).stats
  const after = create({ buy, traits: ['Bruiser'] }).stats
  expect(after.scores.STR).toBe(13)
  expect(after.melee).toBe(before.melee + 1)
  expect(after.grapple).toBe(before.grapple + 1)
})
