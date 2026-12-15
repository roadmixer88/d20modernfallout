import { expect, test } from 'vitest'
import { creationContext, initialDraft, startingChoiceProblems } from './character-creation.js'
import { speciesChange, speciesStats } from './species-change.js'

const hero = {
  ...initialDraft, name: 'Ada', background: 'Wastelander', age: '25', className: 'Strong', talent: 'Extreme Effort',
  method: 'rolled', rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
  occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'], occupationFeat: 'Combat Martial Arts',
  ranks: { 'core.skill.jump': 4, 'core.skill.demolitions': 4 }, startingGear: { packageName: 'Wastelander' },
}
const change = (draft, species) => speciesChange(draft, creationContext(draft), species)

test('the species preview uses live wizard totals and restores stored benefits on return', () => {
  const original = structuredClone(hero)
  const { previous, proposed, warnings } = change(hero, 'Deathclaw')
  expect(previous).toMatchObject({ effectiveLevel: 1, maxHP: 9, skillPoints: 16 })
  expect(proposed).toMatchObject({ effectiveLevel: 4, maxHP: 15, skillPoints: 8 })
  const lines = warnings.join(' ')
  for (const text of ['Wastelander background', 'Military occupation', 'Climb', 'Combat Martial Arts',
    'Survival +3 ranks', 'Toughness', 'Unavailable purchased ranks · Demolitions', '4 of 8', 'Deathclaw package']) {
    expect(lines).toContain(text)
  }
  const back = change({ ...hero, species: 'Deathclaw' }, 'Human')
  expect(back.proposed).toEqual(previous)
  expect(back.warnings.join(' ')).toContain('Restored · Wastelander background, Military occupation, Wastelander starting package')
  expect(back.warnings.join(' ')).toContain('Restored purchased ranks · Demolitions')
  expect(hero).toEqual(original)
  expect(change(hero, 'Human')).toEqual({ previous, proposed: previous, warnings: [] })
  const trained = { ...hero, occupationSkills: ['Climb', 'Hide'], ranks: { 'core.skill.hide': 4 } }
  expect(change(trained, 'Deathclaw').warnings).toContain('Hide · Rank cost 1 → 2, cap 4 → 2.')
})

test('incomplete scores, pending backgrounds and missing class never yield provisional totals', () => {
  for (const draft of [initialDraft, { ...hero, method: 'buy' }, { ...hero, rolled: {} }, { ...hero, className: '' }]) {
    expect(change(draft, 'Ghoul')).toMatchObject({ previous: null, proposed: null })
  }
  const human = change({ ...hero, species: 'Ghoul', background: '' }, 'Human')
  expect(human.proposed).toBeNull()
  expect(human.warnings).toContain('Choose a Human background.')
  const low = { ...hero, rolled: { ...hero.rolled, INT: 3 } }
  expect(change(low, 'Deathclaw').proposed).toBeNull()
  expect(change(low, 'Deathclaw').warnings.join(' ')).toContain('at least 1')
})

test('Super Mutant totals require a valid Intelligence result and reuse it on return', () => {
  for (const mutantIntelligence of ['', '0', '23']) {
    const draft = { ...hero, mutantIntelligence }
    const preview = change(draft, 'Super Mutant')
    expect(preview.proposed).toBeNull()
    expect(preview.warnings.join(' ')).toContain('Intelligence')
    const applied = { ...draft, species: 'Super Mutant' }
    expect(speciesStats(applied, creationContext(applied))).toBeNull()
  }
  expect(change({ ...hero, mutantIntelligence: '10' }, 'Super Mutant').proposed)
    .toMatchObject({ effectiveLevel: 3, scores: { INT: 10 }, skillPoints: 12 })
})

test('species restrictions identify lost talent specializations, traits, extra feats and purchased ranks', () => {
  const draft = { ...hero, species: 'Ghoul', className: 'Smart', talent: 'Smarty Pants 1', talentOption: 'Computer Use',
    traits: ['Fear the Reaper'], featThree: 'Alertness', ranks: { 'core.skill.computer-use': 1 } }
  const lines = change(draft, 'Deathclaw').warnings.join(' ')
  expect(lines).toContain('Smarty Pants 1 (Computer Use)')
  expect(lines).toContain('Fear the Reaper')
  expect(lines).toContain('Alertness (extra feat)')
  expect(lines).toContain('Unavailable purchased ranks · Computer Use')
  expect(lines).not.toContain('Toughness')
  const applied = { ...draft, species: 'Deathclaw' }
  expect(startingChoiceProblems(applied, creationContext(applied)).talent).toContain('eligible skill')
  expect(change(applied, 'Ghoul').warnings.join(' ')).toContain('Restored')
})

test('Ghoul adjustments recheck chosen feat prerequisites by name', () => {
  const draft = { ...hero, rolled: { ...hero.rolled, STR: 14 }, featOne: 'Power Attack', featTwo: 'Cleave' }
  const lines = change(draft, 'Ghoul').warnings.join(' ')
  expect(lines).toContain('Power Attack · Needs STR at least 13')
  expect(lines).toContain('Cleave')
})
