import { expect, test } from 'vitest'
import { activateAbility, advanceAbilities, availableAbilities } from '../../../packages/rules/activations.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { sampleCharacter } from './sample.js'
import { activationCheck } from './ability-activation.js'

test.each([
  [false, false, false, -8], [true, false, false, -4], [false, true, false, -4],
  [false, false, true, -4], [true, false, true, 0], [true, true, false, 0],
  [false, 'stored', false, -8], [false, 'stored', true, -4],
])('Surgery feat %s, carried kit %s, external kit %s (Core pp. 75–76)', (feat, carried, externalKit, penalty) => {
  const inventory = carried === 'stored' ? [{ ...medic.inventory[0], carryStatus: 'stored' }] : carried ? medic.inventory : []
  const actor = { ...medic, feats: feat ? medic.feats : [], inventory }
  const rolls = []
  activateAbility(actor, [patient], { id: 'core.surgery', targets: [patient.id], externalKit }, {
    resolveCheck: activationCheck, roll: spec => { rolls.push(spec); return 1 },
  })
  expect(rolls[0].modifier).toBe(activationCheck(actor, { skill: 'treat-injury' }).modifier + penalty)
  expect(rolls[0].rows.filter(([label]) => label.startsWith('Missing '))).toHaveLength(-penalty / 4)
})

const patient = { ...sampleCharacter, id: 'ally', name: 'Kit', hp: 4 }
const medic = {
  ...sampleCharacter, id: 'doc', level: 10, classes: [{ name: 'Field Medic', levels: 10 }],
  inventory: [{ name: 'Surgery kit', quantity: 1 }],
  feats: [{ name: 'Surgery' }], talents: [{ name: 'Healing Touch 1' }],
}
const hero = talent => ({ ...sampleCharacter, id: 'actor', actionPoints: 3, talents: [{ name: talent }] })

function apply(actor, slug, results, ally, input) {
  const rolls = []
  const result = activateAbility(actor, ally ? [ally] : [], { id: 'core.' + slug, targets: ally ? [ally.id] : [], input }, {
    resolveCheck: (_, check) => check.save
      ? { modifier: 4, targets: ['save.all', 'save.' + check.save.toLowerCase()] }
      : { modifier: 12, targets: ['skill.treat-injury.check'] },
    roll: spec => {
      rolls.push(spec)
      return results.shift()
    },
  })
  return { ...result, rolls }
}

test.each([[22, false], [24, true], [26, true]])('Defensive Roll checks massive damage after halving %i damage (Core pp. 24, 142, 174)', (input, massive) => {
  const actor = { ...hero('Defensive Roll'), hp: 21, conditions: [
    { id: 'pool', temporaryHp: 1 }, { kind: 'ability', duration: 'damage', effects: [{ target: 'stat.damage-reduction', value: 5 }] },
  ] }
  const { updated } = apply(actor, 'defensive-roll', [24], null, input)
  expect(updated.hp).toBe(22 - input / 2)
  expect(updated.conditions.some(c => c.duration === 'damage')).toBe(false)
  expect(updated.conditions.filter(c => c.kind === 'massive-damage')).toHaveLength(massive ? 1 : 0)
})

test('Defensive Roll rejects non-threatening damage and applies the Reflex result through temporary HP (Core pp. 24, 133)', () => {
  const actor = { ...hero('Defensive Roll'), hp: 7, conditions: [{ id: 'pool', temporaryHp: 2 }] }
  expect(apply(actor, 'defensive-roll', [], null, 8)).toMatchObject({ rolls: [], error: expect.any(String) })
  const saved = apply(actor, 'defensive-roll', [9], null, 9)
  expect(saved.updated).toMatchObject({ actionPoints: 2, hp: 5, conditions: [{ temporaryHp: 0 }] })
  expect(apply(actor, 'defensive-roll', [8], null, 9).updated.hp).toBe(0)
  expect(apply(actor, 'defensive-roll', [24], null, 30).updated.hp).toBe(-6)
  expect(apply({ ...actor, hp: 1 }, 'defensive-roll', [5], null, 3).updated.hp).toBe(0)
})

test('Stamina restores HP and the declared temporary damage once per evening (Core p. 26)', () => {
  const actor = { ...hero('Stamina'), hp: 24, temporary: { STR: 12, DEX: 11, INT: 16 } }
  expect(apply(actor, 'stamina', []).error).toBeTruthy()
  const rested = apply(actor, 'stamina-str', []).updated
  expect(rested.temporary).toEqual({ STR: null, DEX: 11, INT: 16 })
  expect(apply(rested, 'stamina-dex', []).error).toBeTruthy()
  const tomorrow = advanceAbilities({ ...rested, hp: 17 }, { type: 'day' }).updated
  expect(apply(tomorrow, 'stamina-dex', []).updated).toMatchObject({ hp: 23, temporary: { DEX: 13 } })
})

test('Surgery rolls time and patient-level healing, caps fatigue and enforces independent patient clocks (Core pp. 75–76, 182)', () => {
  const result = apply(medic, 'surgery', [31, 6, 30], { ...patient, hp: -3 })
  expect(result.rolls).toMatchObject([{ dice: '1d20' }, { dice: '1d4', modifier: 3 }, { dice: '3d6', modifier: 12 }])
  const healed = result.others[0]
  expect(healed.hp).toBe(24)
  expect(healed.conditions).toMatchObject([{ kind: 'surgery', durationMinutes: 1440 }, { kind: 'surgical-fatigue', durationMinutes: 360 }])
  expect(getAbilityCheck(healed, 'STR').effectiveScore).toBe(12)
  expect(apply(medic, 'surgery', [], { ...healed, hp: 10 }).error).toContain('24')
  expect(advanceAbilities(healed, { type: 'day' }).updated.conditions).toEqual([])
  expect(apply(medic, 'surgery', [19, 3], patient).others[0]).toEqual(patient)
  const kit = { ...hero('Stamina'), inventory: [{ name: 'Surgery kit' }] }
  expect(availableAbilities(kit).find(a => a.id === 'core.surgery').check.bonus).toBe(-4)
})

test('Medical Mastery skips the d20 and shares treatment limits (Core p. 182)', () => {
  const result = apply(medic, 'surgery-mastery', [2, 18], patient)
  expect(result.rolls.map(r => r.dice)).toEqual(['1d4', '3d6'])
  expect(result.others[0].conditions[1].durationMinutes).toBe(20 * 60)
  const medical = apply(medic, 'restore-hp-mastery', [14], patient)
  expect(medical.rolls.map(r => r.dice)).toEqual(['1d4+12'])
  expect(apply(medic, 'restore-hp', [], medical.others[0]).error).toContain('24')
})

test('Medical miracles at −10 HP check the patient after the medic and disallow retries (Core p. 182)', () => {
  const dead = { ...patient, hp: -10 }
  expect(apply(medic, 'medical-miracle', [], patient).error).toBeTruthy()
  const failed = apply(medic, 'minor-medical-miracle', [29], dead)
  expect(failed.rolls).toHaveLength(1)
  expect(apply(medic, 'medical-miracle', [], failed.others[0]).error).toContain('already failed')
  expect(apply(medic, 'minor-medical-miracle', [30, 15], dead).others[0].hp).toBe(0)
  expect(apply(medic, 'medical-miracle', [40, 19], dead).others[0].hp).toBe(-10)
  expect(apply(medic, 'medical-miracle', [40, 20, 5], dead).others[0].hp).toBe(5)
})
