import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { levelAwards } from '../../../packages/rules/level-awards.js'

function fixture(classes, advance, changes = {}) {
  const sheet = {
    ...sampleCharacter, species: 'Human', background: 'Vault Dweller', feats: [], talents: [],
    classes: Object.entries(classes).map(([name, levels]) => ({ name, levels })),
    level: Object.values(classes).reduce((sum, levels) => sum + levels), ...changes,
  }
  const state = progressionState(sheet, progressionCatalog(sheet))
  return draft => levelAwards(sheet, state, state.options.find(o => o.hero.name === advance), draft)
}

const power = { id: 'core.feat.power-attack' }
const cleave = { id: 'core.feat.cleave' }
const toughness = { id: 'core.feat.toughness' }

test.each(['Agender', 'All genders', 'Women'])('Charm (%s) allows distinct repeats and qualifies for Favor and Captivate (Core pp. 31–32)', option => {
  const talents = [{ name: 'Charm', option }]
  const awards = fixture({ Charismatic: 2 }, 'Charismatic', { talents })
  const repeat = value => awards({ talent: { id: 'core.talent.charm', option: value }, general: toughness })
  const duplicate = option === 'Women' ? 'Woman' : option.toUpperCase().replace(' ', '   ')
  expect(repeat('  ' + duplicate + ' ').errors.join()).toContain('different gender')
  expect(repeat('Genderfluid').talents.map(t => t.option)).toEqual([option, 'Genderfluid'])
  const favor = awards({ talent: { id: 'core.talent.favor' }, general: toughness })
  expect(favor.errors).toEqual([])
  const next = fixture({ Charismatic: 4 }, 'Charismatic', { talents: favor.talents })
  expect(next({ talent: { id: 'core.talent.captivate' } }).errors).toEqual([])
})

test('two awards need independent qualification in at least one order (Core pp. 19, 21–22, 77–78, 82)', () => {
  const awards = fixture({ Strong: 1, Smart: 1 }, 'Strong')
  expect(awards().errors).toHaveLength(2)
  expect(awards({ bonus: cleave, general: toughness }).errors.join()).toContain('Power Attack')
  expect(awards({ bonus: power, general: power }).errors.length).toBeGreaterThan(0)
  for (const draft of [{ bonus: power, general: cleave }, { bonus: cleave, general: power }]) {
    const result = awards(draft)
    expect(result.errors).toEqual([])
    expect(result.feats.map(item => item.id)).toEqual([draft.bonus.id, draft.general.id])
  }
  expect(awards().feats).toEqual([])
})

test('skill purchases satisfy prerequisites and cannot be bypassed by confirmation (Apocalypse p. 59)', () => {
  const draft = { general: { id: 'apocalypse.feat.expert-scrounger', confirmed: true }, bonus: power }
  const at = ranks => fixture({ Strong: 5 }, 'Strong', { skills: [{ name: 'Search', ranks }] })(draft)
  expect(at(7.5).errors.join()).toContain('search ranks')
  expect(at(8).errors).toEqual([])
})

test('Savant needs a distinct eligible skill even with existing grants (Core pp. 27–28)', () => {
  const original = [{ name: 'Savant', option: 'Search' }]
  const awards = fixture({ Smart: 2 }, 'Smart', { talents: original })
  const pick = option => awards({ talent: { id: 'core.talent.savant', option }, general: toughness })
  expect(pick('Search').errors).toHaveLength(1)
  expect(pick('Swim').errors).toHaveLength(1)
  expect(pick('Repair').talents.at(-1)).toMatchObject({ name: 'Savant', option: 'Repair' })
  expect(original).toHaveLength(1)
})

test('specializations require a full set of distinct choices and manual checks require confirmation', () => {
  const awards = fixture({ Strong: 1, Smart: 1 }, 'Strong')
  const builder = { id: 'core.feat.builder', confirmed: true }
  const pick = general => awards({ bonus: power, general })
  const slot = pick(builder).slots.at(-1)
  expect(slot.count).toBe(2)
  const [first, second] = slot.choices
  expect(pick({ ...builder, option: first + ', ' + first }).errors).toHaveLength(1)
  expect(pick({ ...builder, option: first + ', ' + second }).errors).toEqual([])
  const wild = { id: 'core.feat.wild-talent', option: 'Example' }
  expect(pick(wild).errors.join()).toContain('Confirm eligibility')
  expect(pick({ ...wild, confirmed: true }).errors).toEqual([])
})
