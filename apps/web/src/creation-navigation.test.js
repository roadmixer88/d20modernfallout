import { expect, test } from 'vitest'
import { creationContext, firstInvalidStep, initialDraft, stepProblems } from './character-creation.js'

const draft = {
  ...initialDraft, name: 'Cam', background: 'Wastelander', age: '25', className: 'Strong',
  method: 'rolled', rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
}

test('forward checks stop at the first blocker and exclude the destination itself', () => {
  const context = creationContext(draft)
  expect(firstInvalidStep(3, draft, context)).toBe(-1)
  expect(firstInvalidStep(5, draft, context)).toBe(3)
  const edited = { ...draft, age: '' }
  expect(firstInvalidStep(5, edited, creationContext(edited))).toBe(0)
})

test('an incomplete roll and a missing Super Mutant Intelligence roll are independent issues', () => {
  const mutant = { ...draft, species: 'Super Mutant', rolled: {} }
  expect(Object.keys(stepProblems(1, mutant, creationContext(mutant)))).toEqual(['abilities', 'mutantIntelligence'])
})

test('only a selected occupation can require skills and a feat', () => {
  expect(Object.keys(stepProblems(3, draft, creationContext(draft)))).toEqual(['occupation'])
  const military = { ...draft, occupation: 'Military' }
  expect(Object.keys(stepProblems(3, military, creationContext(military)))).toEqual(['occupationSkills', 'occupationFeat'])
})

test('a stale gear package does not hide an invalid Wealth roll', () => {
  const changed = { ...draft, startingGear: { packageName: 'Vault Dweller' }, wealthRoll: '9' }
  const errors = stepProblems(4, changed, creationContext(changed))
  expect(errors.details).toContain('Your origin changed')
  expect(errors.wealthRoll).toContain('2d4 Wealth roll')
})
