import { expect, test } from 'vitest'
import { inventoryProfiles } from '../../../packages/compendium/inventory-profiles.js'
import { conditionRows, d20ConditionRows } from '../../../packages/rules/conditions.js'

const catalog = inventoryProfiles()

function dose(name, kind = 'consumable') {
  const item = catalog.find(item => item.name === name)
  const effects = kind === 'crash' ? item.crash.effects
    : kind === 'withdrawal' ? item.withdrawalEffects : item.activeEffects
  return { name, sourceId: item.id, kind, families: item.families, effects }
}

function total(conditions, target, applies) {
  return conditionRows({ conditions }, [target], applies).reduce((sum, [, value]) => sum + value, 0)
}

test('combination doses compete with each parent per ability in either dose order', () => {
  const parents = [dose('Buffout'), dose('Psycho')]
  const combo = dose('Psychobuff')
  expect(total(parents, 'ability.strength.score')).toBe(5)
  for (const conditions of [[...parents, combo], [combo, ...parents]]) {
    expect(total(conditions, 'ability.strength.score')).toBe(3)
    expect(total(conditions, 'ability.constitution.score')).toBe(3)
    expect(total(conditions, 'ability.dexterity.score')).toBe(5)
    expect(total(conditions, 'ability.intelligence.score')).toBe(-3)
  }
})

test('legacy Berry Mentats competes with Mentats only on applicable Spot checks', () => {
  const berry = dose('Berry Mentats')
  berry.family = 'mentats'
  delete berry.families
  berry.effects = berry.effects.map(effect => effect.scope ? { ...effect, target: 'skill.check' } : effect)
  const target = 'skill.spot.check'
  const living = scope => scope.target === 'living creature'
  expect(total([berry], target)).toBe(0)
  expect(total([berry], target, living)).toBe(2)
  expect(total([berry, dose('Mentats')], target, living)).toBe(2)
  expect(total([berry, dose('Mentats')], target)).toBe(2)
})

test('repeated active penalties count once per source while crashes remain independent', () => {
  const powders = [dose('Healing Powder'), dose('Healing Powder')]
  expect(total(powders, 'attack.roll')).toBe(-1)
  expect(total(powders, 'skill.check')).toBe(-1)
  const conditions = [dose('Voodoo'), dose('Voodoo Plus'), dose('Voodoo', 'crash'), dose('Voodoo Plus', 'crash')]
  expect(total(conditions, 'ability.dexterity.score')).toBe(3 - 2 - 3)
  expect(d20ConditionRows({ conditions }).map(([, value]) => value)).toEqual([2, -2, -2])
})

test('Rad-X caps its own scoped contribution and recalculates after separate expirations', () => {
  const conditions = Array.from({ length: 6 }, () => dose('Rad-X'))
  const target = 'save.fortitude'
  const radiation = scope => scope.against === 'radiation'
  expect(total(conditions, target)).toBe(0)
  expect(total(conditions, target, radiation)).toBe(10)
  expect(total(conditions.slice(1), target, radiation)).toBe(10)
  expect(total(conditions.slice(2), target, radiation)).toBe(8)
  expect(total([...conditions, dose('Med-X', 'withdrawal')], target, radiation)).toBe(8)
})
