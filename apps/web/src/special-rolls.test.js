import { expect, test } from 'vitest'
import {
  actionPointLimit, applySpecialRoll, rollWithTraits, specialRollOptions, transferPoints, trustRecipients,
} from '../../../packages/rules/special-rolls.js'
import { sampleCharacter } from './sample.js'
import { startTotalDefense } from '../../../packages/rules/total-defense.js'

const hero = { ...sampleCharacter, id: 'hero', actionPoints: 5 }
const officer = { ...hero, id: 'officer', name: 'Sky', classes: [{ name: 'Field Officer', levels: 10 }] }
const swindler = { ...hero, classes: [{ name: 'Swindler', levels: 1 }] }
function entry(target = 'skill.check', dice = '1d20', modifier = 2) {
  const targets = [target]
  const { roll, rows } = rollWithTraits(hero, { dice, modifier, targets }, () => .5)
  return { targets, roll, rows, result: roll.total, id: 1 }
}
const boost = (character, roll = entry()) => applySpecialRoll(character, [], roll, 'action-point', () => .99)

test('Core pp. 30, 37 and 188 · highest action die, Faith and No Sweat use the actual character level and temporary Wisdom', () => {
  for (const [level, dice] of [[7, '1d6'], [8, '2d6'], [14, '2d6'], [15, '3d6']]) {
    const high = boost({ ...hero, level })
    expect(high.entry.result).toBe(19)
    expect(high.entry.rows.at(-1)[0]).toContain(dice)
    expect(high.updated.actionPoints).toBe(4)
    expect(boost(high.updated, high.entry).error).toContain('limit')
  }
  const negotiator = { ...hero, level: 8, classes: [{ name: 'Negotiator', levels: 5 }],
    talents: [{ name: 'Faith' }], temporary: { WIS: 16 } }
  expect(boost(negotiator).entry.rows.at(-2)[0]).toContain('3d6')
  expect(boost(negotiator).entry.result).toBe(22)
  expect(boost(negotiator, entry('level.check')).entry.result).toBe(19)
  expect(boost({ ...hero, actionPoints: 0 }).error).toContain('No action')
})

test('Core p. 174 and Future p. 12 · Daredevil Action Boost and the feat apply independently', () => {
  expect(actionPointLimit({ ...hero, feats: [{ name: 'Action Boost' }] })).toBe(1)
  const daredevil = { ...hero, classes: [{ name: 'Daredevil', levels: 4 }], feats: [{ name: 'Action Boost' }] }
  const first = boost(daredevil)
  expect(first.entry.result).toBe(21)
  const second = boost(first.updated, first.entry)
  expect(second.entry.result).toBe(29)
  expect(second.updated.actionPoints).toBe(3)
  expect(boost(second.updated, second.entry).error).toContain('limit')
})

test('Core p. 37 · restrict spends to unresolved eligible d20 checks', () => {
  for (const e of [entry('damage.roll'), entry('roll.custom'), entry('attack.roll', '2d20'),
    { ...entry(), resolved: true }, { ...entry(), take: 10 }, { ...entry(), targets: undefined }]) {
    expect(specialRollOptions(hero, [], e)).toEqual([])
    expect(boost(hero, e).error).toBeTruthy()
  }
})

test('Action Trust checks the acting officer even on an ally’s sheet (Future p. 27, Core pp. 138, 142)', () => {
  for (const actor of [{ ...officer, hp: -3 }, startTotalDefense(officer).updated]) {
    expect(specialRollOptions(hero, [actor], entry()).find(o => o.id === 'trust:officer').disabled).toBeTruthy()
    expect(applySpecialRoll(hero, [actor], entry(), 'trust:officer').error).toBeTruthy()
    expect(actor.actionPoints).toBe(5)
  }
  expect(transferPoints(hero, [startTotalDefense(officer).updated], 'officer', 1).others[0].actionPoints).toBe(6)
})

test('Future p. 27 · Action Trust spends the officer’s AP and adds both dice, transfer is separate', () => {
  expect(trustRecipients(hero, [hero, officer])).toEqual([officer])
  expect(transferPoints(hero, [officer], 'officer', 6).error).toBeTruthy()
  expect(transferPoints(hero, [officer], 'officer', 1.5).error).toBeTruthy()
  expect(transferPoints(officer, [hero], 'hero', 2).error).toBeTruthy()
  const transfer = transferPoints(hero, [officer], 'officer', 5)
  expect(transfer.others[0].actionPoints).toBe(10)
  const trust = applySpecialRoll(transfer.updated, transfer.others, entry(), 'trust:officer', () => .99)
  expect(trust.entry.result).toBe(25)
  expect(trust.updated.actionPoints).toBe(0)
  expect(trust.others[0].actionPoints).toBe(9)
  expect(applySpecialRoll(hero, trust.others, entry(), 'trust:officer').error).toContain('limit')
  expect(officer.actionPoints).toBe(5)
})

test('Future p. 31 · Cheat Fate keeps a worse result, rerolling extra damage dice and retaining the damage floor', () => {
  const damage = { ...entry('damage.roll', '1d6-3', 4), rows: [['Swift Strike', 4, { extraDice: '1d6', name: 'Swift Strike' }]], minimum: 1 }
  const next = applySpecialRoll(swindler, [], damage, 'cheat-fate', () => 0)
  expect(next.entry.roll.total).toBe(-1)
  expect(next.entry.result).toBe(1)
  expect(next.entry.rows[0][1]).toBe(1)
  expect(next.entry.rows.at(-1)[1]).toBe(String(damage.result))
  expect(applySpecialRoll(next.updated, [], entry(), 'cheat-fate').error).toContain('today')
  expect(specialRollOptions(swindler, [], { ...damage, resolved: true })).toEqual([])
})

test('Apocalypse p. 43 · Dual Brains keeps the best d20 for Will only, preserving the breakdown', () => {
  const character = { ...hero, mutations: ['Dual Brains'] }
  const values = [0, .95]
  const spec = { dice: '1d20', modifier: -2, rows: [['Modifier', -2]], targets: ['save.all', 'save.will'] }
  const best = rollWithTraits(character, spec, () => values.shift())
  expect(best.roll.total).toBe(18)
  expect(best.rows.at(-1)[1]).toBe('1')
  expect(rollWithTraits(character, { ...spec, targets: ['save.reflex'] }, () => 0).rows).toEqual(spec.rows)
})

test('Core p. 81 · Blind-Fight applies once to a declared miss chance', () => {
  const blind = { ...hero, feats: [{ name: 'Blind-Fight' }] }
  const next = applySpecialRoll(blind, [], entry('roll.custom', '1d100', 0), 'blind-fight', () => .99)
  expect(next.entry.result).toBe(100)
  expect(specialRollOptions(blind, [], next.entry)).toEqual([])
  expect(specialRollOptions(blind, [], entry('roll.custom'))).toEqual([])
})
