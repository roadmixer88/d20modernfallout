import { expect, test } from 'vitest'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { activateAbility, advanceAbilities, consumeRoll } from '../../../packages/rules/activations.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { supplementActivations } from '../../../packages/rules/supplement-activations.js'
import { sampleCharacter } from './sample.js'

const hero = (name, levels, extra = {}) => ({
  ...sampleCharacter, id: 'actor', level: levels, classes: [{ name, levels }], ...extra,
})
const feature = (sheet, name) => supplementActivations(sheet).find(a => a.name === name)
const activate = (sheet, name) => activateAbility(sheet, [], { id: feature(sheet, name).id }, {})
const round = sheet => advanceAbilities(sheet, { type: 'round' }).updated

test.each([[3,1],[5,2]])('FUTURE-08 Ambassador %i rounds Open Arms down and respects stronger competence (Future p. 18)', (level, amount) => {
  const target = 'skill.diplomacy.check'
  const sheet = activate(hero('Ambassador', level), 'Open Arms').updated
  expect(conditionTotal(sheet, target)).toBe(amount)
  const stronger = { kind: 'custom', name: 'Credentials', effects: [{ op: 'add', target, value: 3, bonusType: 'competence' }] }
  expect(conditionTotal({ ...sheet, conditions: [...sheet.conditions, stronger] }, target)).toBe(3)
})

test('FUTURE-20 Field Officer 5 gets two Defense for one round (Future p. 27)', () => {
  const sheet = activate(hero('Field Officer', 5), 'Uncanny Survival').updated
  expect(conditionTotal(sheet, 'defense.total')).toBe(2)
  expect(conditionTotal(round(sheet), 'defense.total')).toBe(0)
})

test('supplement modes point to distinct, published features and use catalog skill IDs', () => {
  const rules = listCampaignRules()
  const classes = rules.filter(r => /^(future|past|apocalypse)\.class\./.test(r.id))
    .map(r => ({ id: r.id, levels: 10 }))
  const modes = supplementActivations({ ...sampleCharacter, classes })
  expect(new Set(modes.map(a => a.id)).size).toBe(modes.length)
  for (const mode of modes) {
    const rule = rules.find(r => mode.id === r.id || mode.id.startsWith(r.id + '-'))
    expect(mode.source).toContain(rule.source.file)
    for (const { target } of mode.effects) {
      if (target.startsWith('skill.')) expect(rules.some(r => r.id === 'core.' + target.slice(0, -6))).toBe(true)
    }
  }
})

test('Future PDF p. 21 · Ability Surge changes scores and Defense, then fatigues or costs an AP', () => {
  const actor = hero('Dreadnought', 2)
  const surged = activate(actor, 'Ability Surge').updated
  expect(getAbilityCheck(surged, 'STR').effectiveScore).toBe(22)
  expect(conditionTotal(surged, 'defense.total')).toBe(-2)
  const lastRound = round(surged)
  const tired = round(lastRound)
  expect(getAbilityCheck(tired, 'STR').effectiveScore).toBe(12)
  expect(getAbilityCheck(tired, 'DEX').effectiveScore).toBe(12)
  expect(conditionTotal(tired, 'defense.total')).toBe(0)
  expect(getAbilityCheck(round(round(tired)), 'STR').effectiveScore).toBe(14)
  expect(activate(tired, 'Ability Surge').error).toBeTruthy()
  const rested = advanceAbilities(lastRound, { type: 'round', id: lastRound.conditions[0].id, prevent: true }).updated
  expect(rested.actionPoints).toBe(actor.actionPoints - 1)
  expect(getAbilityCheck(rested, 'STR').effectiveScore).toBe(14)
  expect(feature(hero('Dreadnought', 5), 'Ability Surge').limit.uses).toBe(2)
  expect(feature(hero('Dreadnought', 8), 'Ability Surge').limit.uses).toBe(3)
})

test('Future PDF pp. 25–26 and Past PDF pp. 35–36 keep the two Explorers distinct', () => {
  expect(supplementActivations(sampleCharacter)).toEqual([])
  const expedition = hero('Expedition Explorer', 10)
  expect(supplementActivations(expedition).map(a => a.name)).toEqual(['Sweep'])
  const ruins = hero('Ruins Explorer', 5, { skills: [{ name: 'Knowledge (history)', ranks: 5 }] })
  expect(feature(ruins, 'Sweep')).toBeUndefined()
  expect(feature(ruins, 'Explorer Lore').check).toEqual({ ability: 'INT', bonus: 7 })
  expect(activate(ruins, 'Extra Step').updated.actionPoints).toBe(ruins.actionPoints - 1)
  expect(activate(hero('Ruins Explorer', 10), 'Extra Step').updated.actionPoints).toBe(ruins.actionPoints)
  expect(savingThrow(activate(ruins, 'Resolve').updated, 'Will', { against: 'fear' }).modifier).toBe(3)
})

test('Apocalypse PDF pp. 62–63 · Mishap Sense stacks with Trap Sense only for the matching roll', () => {
  const sheet = hero('Salvager', 5, { classes: [
    { name: 'Salvager', levels: 5 }, { name: 'Ruins Explorer', levels: 4 },
  ] })
  const ready = activate(activate(sheet, 'Trap Sense').updated, 'Mishap Sense').updated
  expect(savingThrow(consumeRoll(ready, ['save.will']), 'Reflex').modifier).toBe(6)
  expect(savingThrow(consumeRoll(ready, ['save.reflex']), 'Reflex').modifier).toBe(4)
  expect(feature(sheet, 'Jury-Rig').effects[0]).toMatchObject({ value: 2, bonusType: 'competence' })
})

test('Future PDF p. 27 · leadership uses the greater bonus, then both, and tactics checks each ally in the DC', () => {
  const actor = hero('Field Officer', 5, { temporary: { CHA: 16 } })
  expect(feature({ ...actor, classes: [{ name: 'Field Officer', levels: 4 }] }, 'Leadership').effects[0].value).toBe(3)
  expect(feature(actor, 'August Leadership').effects[0].value).toBe(4)
  const allies = ['a', 'b'].map(id => ({ ...sampleCharacter, id }))
  const request = { id: feature(actor, 'Tactical Expertise · Defense').id, targets: ['a', 'b'] }
  const tactics = total => activateAbility(actor, allies, request, {
    resolveCheck: (_, check) => ({ modifier: 3, targets: ['skill.' + check.skill + '.check'] }),
    roll: () => total,
  })
  expect(tactics(16).others).toHaveLength(0)
  const success = tactics(17)
  expect(success.others.map(ally => conditionTotal(ally, 'defense.total'))).toEqual([1, 1])
  expect(conditionTotal(success.updated, 'defense.total')).toBe(0)
})

test('Future PDF pp. 31–35 · target and damage modes remain situational', () => {
  const tracer = hero('Tracer', 8)
  expect(activate(tracer, 'Target Species').error).toBeTruthy()
  const chosen = { ...tracer, specialAbilities: [{ id: 'future.rule.tracer-target-species', option: 'Human' }] }
  const targeted = activate(chosen, 'Target Species · Human').updated
  const strike = activate(targeted, 'Swift Strike').updated
  expect(strike.conditions.at(-1).extraDamageDice).toBe(3)
  const after = consumeRoll(strike, ['damage.roll'])
  expect(after.conditions).toHaveLength(1)
  expect(conditionTotal(after, 'damage.roll')).toBe(2)
  const lucky = activate(hero('Swindler', 7), 'Fortune’s Favor').updated
  expect(lucky.actionPoints).toBe(sampleCharacter.actionPoints - 1)
  expect(conditionTotal(lucky, 'defense.total')).toBe(4)
  expect(conditionTotal(round(lucky), 'defense.total')).toBe(0)
})
