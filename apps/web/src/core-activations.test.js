import { expect, test } from 'vitest'
import { activateAbility, activeAbilities, advanceAbilities, consumeRoll } from '../../../packages/rules/activations.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { coreActivations } from '../../../packages/rules/core-activations.js'
import { sampleCharacter } from './sample.js'

const rowan = { ...sampleCharacter, id: 'rowan', actionPoints: 3 }
const ally = { ...rowan, id: 'ally', name: 'Ally' }
function hero(name, levels, ...talents) {
  return { ...rowan, level: levels, classes: [{ name, levels }], talents: talents.map(name => ({ name })) }
}
function use(actor, slug, totals = [], targets = []) {
  return activateAbility(actor, targets, { id: 'core.' + slug, targets: targets.map(t => t.id) }, {
    roll: () => totals.shift(), resolveCheck: () => ({ modifier: 0, targets: [] }),
  })
}

test('Rowan can reserve Extreme Effort for Strength or a Strength skill, never attacks (Core p. 22)', () => {
  const { updated } = use(rowan, 'extreme-effort')
  expect(conditionTotal(updated, 'ability.STR.check')).toBe(2)
  expect(conditionTotal(updated, 'skill.climb.check')).toBe(2)
  expect(conditionTotal(updated, 'attack.melee.roll')).toBe(0)
  expect(consumeRoll(updated, ['skill.listen.check'])).toBe(updated)
  expect(activeAbilities(consumeRoll(updated, ['skill.jump.check']))).toEqual([])
  expect(use(rowan, 'second-wind').error).toBeTruthy()
  const strong = hero('Strong', 5, 'Extreme Effort', 'Improved Extreme Effort', 'Advanced Extreme Effort')
  expect(coreActivations(strong)).toMatchObject([{ name: 'Advanced Extreme Effort', effects: expect.arrayContaining([
    { target: 'skill.swim.check', value: 6 },
  ]) }, { id: 'core.surgery' }])
})

test('Second Wind spends an action point only when healing is possible (Core p. 26)', () => {
  const tough = { ...hero('Tough', 1, 'Second Wind'), hp: 23 }
  const { updated } = use(tough, 'second-wind')
  expect(updated).toMatchObject({ actionPoints: 2, hp: 24 })
  expect(use(updated, 'second-wind').error).toBeTruthy()
  expect(use({ ...tough, actionPoints: 0 }, 'second-wind').error).toBeTruthy()
})

test('Plan shares one check and tapers after the third round (Core p. 28)', () => {
  const smart = hero('Smart', 3, 'Plan')
  expect(use(smart, 'plan', [25], [ally]).error).toBeTruthy()
  expect(use(smart, 'plan', [9], [smart, ally]).others).toEqual([])
  const { updated, others } = use(smart, 'plan', [25], [smart, ally])
  expect(conditionTotal(others[0], 'attack.roll')).toBe(3)
  let next = updated
  for (const bonus of [3, 3, 3, 2, 1, 0]) {
    expect(conditionTotal(next, 'skill.check')).toBe(bonus)
    next = advanceAbilities(next, { type: 'round' }).updated
  }
})

test('Exploit Weakness starts only on a successful check and expires with combat (Core p. 28)', () => {
  const smart = hero('Smart', 3, 'Exploit Weakness')
  expect(coreActivations(smart)[0].check).toEqual({ ability: 'INT', bonus: 3, dc: 15 })
  expect(activeAbilities(use(smart, 'exploit-weakness', [14]).updated)).toEqual([])
  const { updated } = use(smart, 'exploit-weakness', [15])
  expect(activeAbilities(updated)).toMatchObject([{ sourceId: 'core.exploit-weakness' }])
  expect(activeAbilities(advanceAbilities(updated, { type: 'combat' }).updated)).toEqual([])
})

test('Repeated Improved Aid Another and base Will scale independently (Core pp. 29–30, 149)', () => {
  const dedicated = { ...hero('Dedicated', 7, 'Improved Aid Another', 'Improved Aid Another', 'Aware'),
    classBonuses: { will: 5 } }
  expect(conditionTotal(use(dedicated, 'aid-defense', [], [ally]).others[0], 'defense.total')).toBe(4)
  expect(conditionTotal(use(dedicated, 'aware').updated, 'skill.listen.check')).toBe(5)
})

test('Greater Inspiration includes the lower tier and excludes the speaker (Core p. 32)', () => {
  const lead = { ...hero('Charismatic', 5, 'Inspiration', 'Greater Inspiration'), temporary: { CHA: 16 } }
  expect(use(lead, 'inspiration', [10], [lead]).error).toBeTruthy()
  const { others } = use(lead, 'inspiration', [10], [ally])
  expect(activeAbilities(others[0])).toMatchObject([{ name: 'Greater Inspiration', rounds: 3 }])
  expect(conditionTotal(others[0], 'save.all')).toBe(3)
})

test('Tactical Aid scales by class level and excludes the other mode (Core p. 167)', () => {
  const soldier = hero('Soldier', 7)
  const { updated, others } = use(soldier, 'tactical-aid-defense', [], [soldier, ally])
  expect(activeAbilities(others[0])).toMatchObject([{ rounds: 3 }])
  expect(conditionTotal(updated, 'defense.total')).toBe(2)
  expect(use(updated, 'tactical-aid-attack', [], [updated]).error).toBeTruthy()
})

test('Improved Iron Fist applies the highest action die through the round (Core p. 169)', () => {
  const artist = { ...hero('Martial Artist', 10), level: 15 }
  const { updated } = use(artist, 'iron-fist', [2, 5, 3])
  expect(conditionTotal(updated, 'damage.roll')).toBe(5)
  expect(consumeRoll(updated, ['damage.roll'])).toBe(updated)
  expect(activeAbilities(advanceAbilities(updated, { type: 'round' }).updated)).toEqual([])
})

test('Daredevil 8 chooses two scores and becomes fatigued after the rush (Core p. 174)', () => {
  const daredevil = hero('Daredevil', 8)
  const { updated } = use(daredevil, 'adrenaline-rush-str-dex', [4])
  expect(getAbilityCheck(updated, 'STR').effectiveScore).toBe(18)
  expect(getAbilityCheck(updated, 'DEX').effectiveScore).toBe(18)
  expect(use(updated, 'adrenaline-rush-str-con', [5]).error).toBeTruthy()
  const after = advanceAbilities(updated, { type: 'end', id: activeAbilities(updated)[0].id }, () => 6).updated
  expect(activeAbilities(after)).toMatchObject([{ name: 'Fatigued', rounds: 6 }])
  expect(getAbilityCheck(after, 'STR').effectiveScore).toBe(12)
})

test('Healing Touch adds to Expert Healer after a successful medical kit check (Core pp. 30, 75–76, 182)', () => {
  const medic = hero('Field Medic', 3, 'Healing Touch 1', 'Healing Touch 2')
  const patient = { ...ally, hp: 10 }
  expect(coreActivations(medic)).toMatchObject([
    { healDice: '1d4+7', check: { skill: 'treat-injury', dc: 15 } }, { id: 'core.surgery' },
  ])
  expect(use(medic, 'restore-hp', [14], [patient]).others).toEqual([])
  const { others } = use(medic, 'restore-hp', [15, 9], [patient])
  expect(others[0].hp).toBe(19)
  expect(use(medic, 'restore-hp', [15, 9], others).error).toBeTruthy()
})

test.each([[1, 1], [3, 1], [4, 2], [10, 5]])('Charm uses Charismatic levels and one shared roll at level %i', (levels, half) => {
  const actor = hero('Charismatic', levels)
  actor.classes.push({ name: 'Strong', levels: 2 })
  actor.level += 2
  actor.talents = [' ALL  genders ', 'Genderfluid', 'Agender'].map(option => ({ name: 'Charm', option }))
  const choices = coreActivations(actor).filter(a => a.group === 'core.charm')
  expect(choices).toHaveLength(2)
  expect(choices[0].description).toContain('Genderfluid / Agender')
  for (const [id, value] of [['charm', levels], ['charm-all', half]]) {
    const active = use(actor, id).updated
    expect(activeAbilities(active)[0].effects).toContainEqual({ op: 'add', target: 'skill.diplomacy.check', value })
    expect(use(active, id === 'charm' ? 'charm-all' : 'charm').error).toContain('already')
  }
})
