import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { activateAbility, activeAbilities, availableAbilities, consumeRoll, rollTargetCount, targetCount } from '../../../packages/rules/activations.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { maximumHp } from '../../../packages/rules/character-totals.js'
import { rollFruit } from '../../../packages/rules/fallout-activations.js'

const hero = (name, levels, data = {}) => ({
  ...sampleCharacter, id: 'actor', actionPoints: 2, classes: [{ name, levels }], ...data,
})
const ability = (sheet, name) => availableAbilities(sheet).find(row => row.name === name)
function use(sheet, name, { targets = [], option, roll, resolveCheck } = {}) {
  return activateAbility(sheet, targets, {
    id: ability(sheet, name).id, targets: targets.map(target => target.id), option,
  }, { roll, resolveCheck })
}

test('Future PDF p. 25, FUTURE-11 applies the complete Lore modifier without a die for ordinary lore', () => {
  const actor = hero('Ruins Explorer', 4, { skills: [{ name: 'Knowledge (history)', ranks: 5 }] })
  const roll = vi.fn()
  const result = use(actor, 'Explorer Lore · Take 10', { roll, resolveCheck: (_, check) => ({ modifier: 2 + check.bonus }) })
  expect(result.message).toContain('Check 18')
  expect(roll).not.toHaveBeenCalled()
})

test('Future PDF pp. 34–35 changes a recorded Target Species with one AP only when inactive', () => {
  const original = { id: 'future.rule.tracer-target-species', name: 'Target Species', option: 'Human' }
  const actor = hero('Tracer', 4, { specialAbilities: [original] })
  const name = 'Change Target Species'
  expect(use(actor, name, { option: ' human ' }).error).toBeTruthy()
  const active = use(actor, 'Target Species · Human').updated
  expect(use(active, name, { option: 'Ghoul' }).error).toBeTruthy()
  const { updated } = use(actor, name, { option: ' Ghoul ' })
  expect(updated.actionPoints).toBe(1)
  expect(updated.specialAbilities).toEqual([{ ...original, option: 'Ghoul' }])
  expect(original.option).toBe('Human')
  expect(ability(updated, 'Target Species · Ghoul')).toBeDefined()
})

test('Future PDF p. 27 Commanding Presence preserves custom definitions and clears surgical fatigue', () => {
  const actor = hero('Field Officer', 8)
  const stunned = { name: 'Stunned', kind: 'custom', active: true, effects: [] }
  const ally = hero('Strong', 2, { id: 'ally', conditions: [stunned, { kind: 'surgical-fatigue', name: 'Surgical fatigue' }] })
  const aid = (condition, result) => use(actor, 'Commanding Presence · ' + condition, {
    targets: [ally], resolveCheck: () => ({ modifier: 1 }), roll: () => result,
  })
  expect(aid('Shaken', 20).error).toBeTruthy()
  expect(aid('Stunned', 19).others).toEqual([])
  expect(aid('Stunned', 20).others[0].conditions[0]).toEqual({ ...stunned, active: false })
  expect(aid('Fatigued', 20).others[0].conditions).toEqual([stunned])
})

test('Fallout PDF pp. 34–37 inspiration rolls one recipient cap per activation and Tech Fear rolls both outcomes', () => {
  const actor = hero('Cult of Tech', 10, { skills: [{ name: 'Knowledge (technology)', ranks: 8 }] })
  const name = 'Inspire Masses'
  const inspire = ability(actor, name)
  const targets = ['a', 'b'].map(id => hero('Strong', 1, { id }))
  expect(inspire.targetDice).toBe('1d10')
  expect(use(actor, name, { targets }).error).toBeTruthy()
  const { updated } = rollTargetCount(actor, inspire.id, () => 1)
  expect(rollTargetCount(updated, inspire.id, () => 2).error).toBeTruthy()
  expect(use(updated, name, { targets }).error).toBeTruthy()
  const applied = use(updated, name, { targets: targets.slice(0, 1) })
  expect(targetCount(applied.updated, inspire)).toBeUndefined()
  expect(conditionTotal(applied.others[0], 'skill.check')).toBe(2)
  const roll = vi.fn().mockReturnValueOnce(20).mockReturnValueOnce(4).mockReturnValueOnce(6)
  const fear = use(actor, 'Tech Fear', { roll, resolveCheck: () => ({ modifier: 3 }) })
  expect(fear.message).toContain('Opponents 4. Rounds stunned 6.')
  expect(roll.mock.calls.map(([spec]) => spec.dice)).toEqual(['1d20', '1d6', '1d6'])
})

test('Fallout PDF pp. 38–39, 43–44 poison cures preserve unrelated effects and respect shared limits', () => {
  const actor = hero('Den Leader', 1)
  const patient = hero('Strong', 1, { id: 'ally', species: 'Deathclaw', hp: 3,
    conditions: [{ name: 'Poison', kind: 'custom', effects: [] }, { name: 'Poisoned', kind: 'withdrawal', effects: [] }] })
  const { updated, others } = use(actor, 'Healing Saliva · Cure Poison', { targets: [patient] })
  expect(others[0].conditions[0].active).toBe(false)
  expect(others[0].conditions[1]).toEqual(patient.conditions[1])
  expect(use(updated, 'Healing Saliva', { targets: others }).error).toContain('day')
  expect(use(hero('Shaman', 8), 'Spirit Healing · Cure Poison', { targets: others }).error).toBeTruthy()
})

test('Fallout PDF pp. 17–21 perk scopes distinguish radiation and use one approved fruit result', () => {
  const actor = hero('Strong', 3, { hp: 1, feats: ['Way of the Fruit', 'Rad Resistance', 'Rad Resistance'].map(name => ({ name })) })
  const rad = use(actor, 'Rad Resistance').updated
  expect(conditionTotal(rad, 'save.radiation')).toBe(2)
  expect(consumeRoll(rad, ['save.all', 'save.fortitude'])).toBe(rad)
  expect(activeAbilities(consumeRoll(rad, ['save.radiation']))).toHaveLength(0)
  const name = 'Way of the Fruit'
  const fruit = ability(actor, name)
  const heal = vi.fn().mockReturnValueOnce(6).mockReturnValueOnce(32)
  expect(use(actor, name, { roll: heal }).updated.hp).toBe(maximumHp(actor))
  expect(heal.mock.calls.map(([spec]) => spec.dice)).toEqual(['1d12', '4d8+1'])
  const constitution = use(actor, name, { roll: () => 2 }).updated
  expect(conditionTotal(constitution, 'ability.constitution.score')).toBe(5)
  expect(constitution.hp).toBeGreaterThan(actor.hp)
  expect(rollFruit(fruit, () => 7).name).toContain('3 hours')
  expect(rollFruit(fruit, () => 10).effects).toHaveLength(2)
})
