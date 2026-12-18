import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { inventoryProfiles } from '../../../packages/compendium/inventory-profiles.js'
import { addictionEvent, changeConditions, endDose, startWithdrawal, takeDose } from '../../../packages/rules/chem-effects.js'
import { maximumHp, savingThrow } from '../../../packages/rules/character-totals.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { damageReduction } from '../../../packages/rules/damage.js'

const profiles = inventoryProfiles()
const profile = name => profiles.find(item => item.name === name)

const flower = { ...sampleCharacter, feats: [{ name: 'Flower Child' }] }

test.each([['Mentats', 20], ['Orange Mentats', 40]])('FALLOUT-02 %s addiction includes its exact cutoff (Drugs p. 1)', (name, cutoff) => {
  const addicted = roll => takeDose(sampleCharacter, profile(name), () => roll).conditions.some(c => c.kind === 'addiction')
  expect(addicted(cutoff)).toBe(true)
  expect(addicted(cutoff + 1)).toBe(false)
})

test('Psychotic scales Psycho magnitudes without changing timing, risk or the next patient’s dose', () => {
  const hero = { ...sampleCharacter, species: 'Super Mutant', feats: [{ name: 'Psychotic' }] }
  const psycho = profile('Psycho')
  const active = { ...hero, ...takeDose(hero, psycho, () => 30) }
  expect(active.conditions).toMatchObject([{ kind: 'addiction', reuseIntervalHours: 24 }, { durationMinutes: 360 }])
  expect(['STR', 'DEX', 'INT'].map(key => getAbilityCheck(active, key).effectiveScore)).toEqual([20, 20, 8])
  expect(damageReduction(active)).toBe(10)
  const expired = { ...active, ...endDose(active, active.conditions[1]) }
  const withdrawal = startWithdrawal(expired, psycho).conditions.at(-1)
  expect(withdrawal.effects.map(e => e.value)).toEqual([-1, -1])
  expect(withdrawal.durationText).toMatch(/12 hours awake.*8 hours/)
  const reliant = { ...hero, specialAbilities: [{ name: 'Chemical Reliant' }] }
  const split = takeDose(reliant, psycho, () => 100).conditions
  expect(split.map(c => c.durationMinutes)).toEqual([360, 180])
  expect(split[1].effects[0].value).toBe(-6)
  expect(takeDose(hero, psycho, () => 31).conditions).toHaveLength(1)
  expect(takeDose(sampleCharacter, psycho, () => 31).conditions[0].effects.map(e => e.value)).toEqual([3, 3, -3, 5])
})

test.each([
  [[], 45, 300, 30],
  [['Chemical Resistance'], 22, 150, 15],
  [['Chemical Reliant'], 90, 300, 15],
  [['Chemical Resistance', 'Chemical Reliant'], 45, 150, 7.5],
])('Flower Child multiplies Jet factors before rounding with %j (Fallout pp. 15, 18)', (traits, risk, active, adverse) => {
  const hero = { ...flower, specialAbilities: traits.map(name => ({ name })) }
  const jet = profile('Jet')
  const result = takeDose(hero, jet, () => risk)
  expect(result.conditions).toMatchObject([{ kind: 'addiction', reuseIntervalHours: 24 }, { durationMinutes: active }])
  expect(takeDose(hero, jet, () => risk + 1).conditions.some(c => c.kind === 'addiction')).toBe(false)
  expect(startWithdrawal({ ...hero, ...result }, jet).conditions.at(-1).durationMinutes).toBe(adverse)
})

test('Flower Child shortens aftereffects, preserving active doses, recovery conditions and delayed loss', () => {
  for (const name of ['Voodoo', 'Voodoo Plus']) {
    const dose = takeDose(flower, profile(name), () => 4).conditions.at(-1)
    expect(dose.durationMinutes).toBe(profile(name).durationMinutes)
    expect(dose.crash.durationMinutes).toBe(30)
  }
  const withdrawal = name => startWithdrawal(flower, profile(name), () => 5, { manual: true }).conditions.at(-1)
  expect(withdrawal('Mentats').durationText).toBe('6 hours awake or 4 hours asleep')
  expect(withdrawal('RadAway').durationMinutes).toBe(150)
  expect(withdrawal('Med-X').durationMinutes).toBeUndefined()
  const patient = { ...flower, hp: 1 }
  expect(takeDose(patient, profile('Super Stimpack'), () => 4).conditions.at(-1).durationMinutes).toBe(60)
  expect(takeDose(patient, profile('Healing Powder'), () => 4).conditions.at(-1).durationMinutes).toBe(30)
  expect(takeDose(patient, profile('Stimpak'), () => 4).conditions.at(-1).durationMinutes).toBe(5)
})

test('Ordinary doses cannot reverse death, including Constitution 0 (Core pp. 142, 182)', () => {
  const roll = vi.fn(() => 3)
  for (const patient of [{ hp: -10 }, { hp: -11, conditions: [{ kind: 'failed-miracle' }] }, { hp: 1, temporary: { CON: 0 } }]) {
    for (const name of ['Stimpak', 'Healing Powder', 'Ultra Stimpack', 'Super Stimpack', 'Trauma Pack', 'Buffout', 'RadAway']) {
      expect(takeDose({ ...sampleCharacter, ...patient }, profile(name), roll).error).toMatch(/dead/)
    }
  }
  expect(roll).not.toHaveBeenCalled()
  expect(takeDose({ ...sampleCharacter, hp: -9 }, profile('Stimpak'), roll).hp).toBe(-6)
})

test('Jet withdrawal ends on reuse or expiry and cannot restart within the same interval (FALLOUT-45)', () => {
  const jet = profile('Jet')
  expect(startWithdrawal(sampleCharacter, jet).error).toMatch(/existing addiction/)
  const manual = startWithdrawal(sampleCharacter, jet, undefined, { manual: true })
  expect(manual.conditions.map(c => c.kind)).toEqual(expect.arrayContaining(['withdrawal', 'addiction']))
  const hero = { ...sampleCharacter, ...takeDose(sampleCharacter, jet, () => 1) }
  expect(startWithdrawal(hero, jet, undefined, { manual: true }).error).toMatch(/Overview/)
  const missed = { ...hero, ...startWithdrawal(hero, jet) }
  const withdrawal = missed.conditions.find(c => c.kind === 'withdrawal')
  expect(withdrawal.durationMinutes).toBe(60)
  const expired = { ...missed, ...endDose(missed, withdrawal) }
  for (const manual of [true, false]) expect(startWithdrawal(expired, jet, undefined, { manual }).error).toMatch(/interval/)
  const reused = { ...missed, ...takeDose(missed, jet, () => 100) }
  expect(reused.conditions.some(c => c.kind === 'withdrawal')).toBe(false)
  expect(startWithdrawal(reused, jet).conditions.some(c => c.kind === 'withdrawal')).toBe(true)
})
const withTrait = name => ({ ...sampleCharacter, specialAbilities: [{ name }] })

test('missing maximum preserves current HP and prevents uncapped healing before any roll', () => {
  const character = { ...sampleCharacter, play: [] }
  const roll = vi.fn()
  expect(maximumHp(character)).toBeNull()
  expect(changeConditions(character, []).hp).toBe(character.hp)
  expect(takeDose(character, profile('Healing Powder'), roll).error).toContain('maximum HP')
  expect(roll).not.toHaveBeenCalled()
})

test('zero is a recorded save and natural rolls are checked before comparing to the DC', () => {
  const condition = { id: 'a', name: 'Addiction', successes: 1 }
  const character = { ...sampleCharacter, saves: [['Fortitude', 0], ['Will', '+30']], conditions: [condition] }
  const roll = vi.fn(({ modifier }) => 20 + modifier)
  const success = addictionEvent(character, condition, 'daily', false, roll)
  expect(roll).toHaveBeenCalledWith(expect.objectContaining({ modifier: 0 }))
  expect(success.conditions[0].successes).toBe(2)
  expect(addictionEvent(character, condition, 'resist', false, ({ modifier }) => 1 + modifier).message).toContain('failed')
  expect(savingThrow(character, 'Will').rows.reduce((n, [, v]) => n + v, 0)).toBe(30)
})

test('Chemical Reliant caps Jet addiction, halves withdrawal and separates mixed timed penalties', () => {
  const character = withTrait('Chemical Reliant')
  const jet = takeDose(character, profile('Jet'), () => 100)
  expect(jet.conditions).toMatchObject([{ kind: 'addiction' }, { name: 'Jet', durationMinutes: 300 }])
  const withdrawal = startWithdrawal({ ...character, ...jet }, profile('Jet'))
  expect(withdrawal.conditions.at(-1).durationMinutes).toBe(30)
  const active = { ...character, ...takeDose(character, profile('Psycho'), () => 100) }
  expect(active.conditions.map(c => c.durationMinutes)).toEqual([360, 180])
  expect(getAbilityCheck(active, 'INT').effectiveScore).toBe(11)
  const later = { ...active, ...endDose(active, active.conditions[1]) }
  expect(getAbilityCheck(later, 'INT').effectiveScore).toBe(14)
  expect(getAbilityCheck(later, 'STR').effectiveScore).toBe(17)
  expect(endDose(active, active.conditions[0]).conditions).toEqual([])
})

test('Chemical Resistance halves addiction chance and durations, preserving instant effects', () => {
  const character = withTrait('Chemical Resistance')
  const jet = takeDose(character, profile('Jet'), () => 46)
  expect(jet.conditions).toMatchObject([{ name: 'Jet', durationMinutes: 150 }])
  const voodoo = takeDose(character, profile('Voodoo Plus'), () => 14)
  expect(voodoo.conditions).toMatchObject([{ temporaryHp: 14, durationMinutes: 15, crash: { durationMinutes: 30 } }])
})

test('Glowing One class level 7 reduces rolled healing before the cap, leaving temporary HP alone', () => {
  const patient = { ...sampleCharacter, hp: 1, specialAbilities: [{ name: 'Glowing One' }] }
  for (const levels of [0, 6, 7, 10]) {
    const hero = { ...patient, classes: [{ name: 'Glowing One', levels }] }
    expect(takeDose(hero, profile('Stimpak'), () => 8).hp).toBe(levels >= 7 ? 7 : 9)
    for (const name of ['Healing Powder', 'Super Stimpack', 'Trauma Pack']) {
      expect(takeDose(hero, profile(name), () => 7).hp).toBe(levels >= 7 ? 6 : 8)
    }
    expect(takeDose({ ...hero, hp: 23 }, profile('Stimpak'), () => 8).hp).toBe(24)
    expect(takeDose(hero, profile('Voodoo'), () => 8).conditions.at(-1).temporaryHp).toBe(8)
  }
})

test('Ultra Stimpack scales missing HP and bases both delayed loss outcomes on actual healing', () => {
  const hero = { ...sampleCharacter, classes: [{ name: 'Glowing One', levels: 7 }], hp: 17 }
  const ultra = profile('Ultra Stimpack')
  const active = { ...hero, ...takeDose(hero, ultra, () => 1) }
  expect(active.hp).toBe(22)
  expect(active.conditions[0].healed).toBe(5)
  expect(endDose(active, active.conditions[0], () => 5).hp).toBe(17)
  expect(endDose(active, active.conditions[0], () => 21).hp).toBe(20)
  expect(takeDose({ ...hero, hp: 23 }, ultra, () => 1).hp).toBe(23)
})

test('Herbal Master skips the powder penalty once per patient in 24 hours', () => {
  const treat = c => takeDose(c, profile('Healing Powder'), () => 2, undefined, true)
  const patient = { ...sampleCharacter, ...treat(sampleCharacter) }
  expect(patient.hp).toBe(20)
  expect(patient.conditions).toMatchObject([{ kind: 'herbal', durationMinutes: 1440, effects: [] }])
  expect(treat(patient).error).toMatch(/24/)
  expect(treat({ ...patient, ...endDose(patient, patient.conditions[0]) }).hp).toBe(22)
})

test('two Ultra doses remember actual healing independently, including odd amounts and failed saves', () => {
  const first = { ...sampleCharacter, ...takeDose({ ...sampleCharacter, hp: 15 }, profile('Ultra Stimpack'), () => 2) }
  const second = { ...first, ...takeDose({ ...first, hp: 21 }, profile('Ultra Stimpack'), () => 3) }
  expect(second.conditions.map(c => [c.healed, c.durationMinutes])).toEqual([[9, 120], [3, 180]])
  const failed = { ...second, ...endDose(second, second.conditions[1], () => 5) }
  expect(failed.hp).toBe(21)
  expect(endDose(failed, failed.conditions[0], () => 21).hp).toBe(17)
})
