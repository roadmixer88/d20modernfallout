import { expect, test } from 'vitest'
import { buildCharacter, creationContext, initialDraft, stepProblem } from './character-creation.js'
import { defenseTotal } from './defense.js'
import { deriveLevelOne, originModifiers } from '../../../packages/rules/character-creation.js'
import { basicClasses } from '../../../packages/compendium/character-creation.js'

const rolled = { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 }
const draft = { ...initialDraft, method: 'rolled', rolled, className: 'Strong', species: 'Deathclaw' }
const defense = character => character.play.find(([name]) => name === 'Defense')

test('uses distinct size contributions even when attack and Defense differ', () => {
  const heroClass = basicClasses.find(item => item.name === 'Strong')
  const species = originModifiers({ sizeConsequences: { attack: -1, defense: -2 } })
  const stats = deriveLevelOne({ scores: rolled, heroClass, species })
  expect(stats.defense).toBe(10 + heroClass.defense + 1 - 2)
  expect(stats.melee).toBe(heroClass.bab + 1 - 1)
})

// Fallout d20 Rules PDF pp. 8–9, 13–16. Check the adjusted score before applying any floor.
test('Deathclaw INT 3 fails without Domesticated and reaches exactly 1 with it', () => {
  const low = { ...draft, rolled: { ...rolled, INT: 3 } }
  const invalid = creationContext(low)
  expect(invalid.scores.INT).toBe(0)
  expect(stepProblem(1, low, invalid)).toMatch(/at least 1/)
  const trained = { ...low, traits: ['Domesticated'] }
  const context = creationContext(trained)
  expect(stepProblem(1, trained, context)).toBe('')
  expect(context.scores.INT).toBe(1)
  expect(context.stats.scores.INT).toBe(1)
  expect(buildCharacter(trained, context).abilities.find(a => a.key === 'INT').score).toBe(1)
})

test.each([
  [3, [1, 2, 3, 4, 5, 6, 7]],
  [12, [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16]],
  [18, [1, 2, 3, 4, 5, 6, 14, 15, 16, 17, 19, 20, 21, 22]],
])('Super Mutant base INT %i allows only single-roll outcomes (Fallout PDF p. 14)', (INT, valid) => {
  for (let result = 1; result <= 22; result++) {
    const mutant = { ...draft, rolled: { ...rolled, INT }, species: 'Super Mutant', mutantIntelligence: String(result) }
    const context = creationContext(mutant)
    expect(stepProblem(1, mutant, context) === '').toBe(valid.includes(result))
    expect(context.stats?.scores.INT).toBe(valid.includes(result) ? result : undefined)
  }
})

test('Super Mutant INT replaces the base while Bruiser stays combat-only and Vat Skin applies once', () => {
  const mutant = { ...draft, rolled: { ...rolled, INT: 14 }, species: 'Super Mutant', mutantIntelligence: '18', traits: ['Bruiser', 'Vat Skin'] }
  const context = creationContext(mutant)
  expect(context.scores).toEqual({ STR: 15, DEX: 10, CON: 14, INT: 18, WIS: 12, CHA: 8 })
  expect(context.stats.scores).toEqual(context.scores)
  expect(context.stats.skillPoints).toBe(28)
  const saved = buildCharacter(mutant, context)
  expect(defense(saved)[1]).toBe(15)
  expect(defenseTotal(saved, defense(saved))[1]).toBe(15)
  const missing = { ...mutant, mutantIntelligence: '' }
  expect(stepProblem(1, missing, creationContext(missing))).toMatch(/Intelligence/)
})

// Core PDF pp. 13, 21, 131–134 and CORE-01. Defense = 10 + 1 + 3 + 3 − 1 − 2.
test('Small Frame and Kamikaze agree across preview, saved character and Defense breakdown', () => {
  const selected = { ...draft, traits: ['Small Frame', 'Kamikaze'] }
  const context = creationContext(selected)
  expect(context.scores.DEX).toBe(16)
  expect(context.stats).toMatchObject({ defense: 14, initiative: 5 })
  const saved = buildCharacter(selected, context)
  const [, total, rows] = defenseTotal(saved, defense(saved))
  expect(total).toBe(14)
  expect(Object.fromEntries(rows)).toMatchObject({
    Dexterity: '+3', 'Natural armor (Deathclaw)': '+3', 'Size (large)': '−1', Kamikaze: '−2',
  })
  expect(rows.some(([label]) => label.startsWith('Other recorded'))).toBe(false)
})

// Core PDF pp. 110–111. A zero Dexterity cap differs from an absent one.
test('legacy Defense retains its residual when a recorded armor bonus is removed or replaced', () => {
  const saved = buildCharacter(draft, creationContext(draft))
  saved.armor = [{ name: 'Jacket', defenseBonus: 1 }]
  const stat = ['Defense', 16, [['Base', 10], ['Dexterity', '+2'], ['Equipment bonus', '+1']]]
  expect(defenseTotal(saved, stat)[1]).toBe(16)
  expect(defenseTotal(saved, stat, null)[1]).toBe(15)
  const armor = { name: 'Suit', equipmentBonus: 4 }
  expect(defenseTotal(saved, stat, armor)[1]).toBe(19)
  const [, total, rows] = defenseTotal(saved, stat, { ...armor, maxDexBonus: 0 })
  expect(total).toBe(17)
  expect(rows.filter(([label]) => label.startsWith('Equipment bonus'))).toHaveLength(1)
  expect(Object.fromEntries(rows)).toMatchObject({
    'Equipment bonus (Suit)': '+4', 'Other recorded Defense modifiers': '+3', 'Maximum Dexterity bonus (Suit)': '−2',
  })
})
