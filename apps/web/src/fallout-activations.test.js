import { expect, test } from 'vitest'
import { falloutActivations } from '../../../packages/rules/fallout-activations.js'
import { activateAbility, consumeRoll } from '../../../packages/rules/activations.js'

const hero = (name, levels, extra = {}) => ({
  id: 'actor', name: 'Dust', classes: [{ name, levels }], skills: [], talents: [], abilities: [],
  conditions: [], actionPoints: 2, play: [['Max HP', 20]], hp: 10, ...extra,
})
const ability = (sheet, name) => falloutActivations(sheet).find(a => a.name === name)

test('Fallout PDF pp. 21–22 uses current Strength and only the strongest Hellfire and Brimstone tier', () => {
  const sheet = hero('Strong', 5, {
    abilities: [{ name: 'Strength', key: 'STR', score: 14, mod: 2 }], temporary: { STR: 18 },
    talents: [{ id: 'fallout.talent.big-bully-2' }, { name: 'Hellfire and Brimstone 1' }, { name: 'Hellfire and Brimstone 3' }],
  })
  expect(falloutActivations(sheet)).toHaveLength(2)
  expect(ability(sheet, 'Big Bully 2').effects).toEqual([{ target: 'skill.intimidate.check', value: 4 }])
  expect(ability(sheet, 'Hellfire and Brimstone 3').effects).toEqual([
    { target: 'attack.roll', value: 4, bonusType: 'circumstance' },
    { target: 'save.all', value: 4, bonusType: 'circumstance' },
  ])
})

test('Fallout PDF pp. 24–25 Command Aura charges once for allies and Knight retainers together', () => {
  expect(falloutActivations(hero('Paladin', 3))).toEqual([])
  const actor = hero('Paladin', 4)
  const knight = hero('Knight', 1, { id: 'knight' })
  const ally = hero('Scribe', 1, { id: 'scribe' })
  const { id } = ability(actor, 'Command Aura · Enhanced')
  const { updated, others } = activateAbility(actor, [knight, ally], { id, targets: [knight.id, ally.id] }, {})
  expect(updated.actionPoints).toBe(1)
  expect(updated.conditions).toEqual([])
  expect(others[0].conditions[0].effects.map(e => e.value)).toEqual([3, 3, 3])
  expect(others[1].conditions[0].effects.map(e => e.value)).toEqual([2, 2, 2])
})

test('Fallout PDF pp. 25–26 Scribe Competence copies the technology check modifier only to eligible checks', () => {
  const sheet = hero('Scribe', 8, {
    abilities: [{ name: 'Intelligence', key: 'INT', score: 14, mod: 2 }], temporary: { INT: 16 },
    skills: [{ name: 'Knowledge (technology)', ranks: 8 }],
  })
  expect(ability(sheet, 'Repair Bonus').effects[0]).toMatchObject({ value: 4, bonusType: 'competence' })
  const { id } = ability(sheet, 'Competence')
  const { updated } = activateAbility(sheet, [], { id }, {})
  expect(updated.conditions[0].effects).toContainEqual({ target: 'skill.craft-chemical.check', value: 11, op: 'add' })
  expect(consumeRoll(updated, ['skill.bluff.check']).conditions).toHaveLength(1)
  expect(consumeRoll(updated, ['skill.research.check']).conditions).toEqual([])
})

test('Fallout PDF pp. 32–33 Commander keeps the single ally option and gains the full group action at level 8', () => {
  expect(ability(hero('Commander', 1), 'Tactical Bonus · Defense').disabled).toBeTruthy()
  expect(falloutActivations(hero('Commander', 7))).toHaveLength(2)
  const actor = hero('Commander', 8)
  expect(ability(actor, 'Tactical Bonus · Defense')).toMatchObject({ recipient: 'ally', maxTargets: 1 })
  expect(ability(actor, 'Tactical Bonus · Defense · All')).toMatchObject({
    recipient: 'either', includeSelf: true, rounds: 4, effects: [{ target: 'defense.total', value: 8, bonusType: 'dodge' }],
  })
})

test('Fallout PDF pp. 34–38 separates rank, level and campaign ruling scaling', () => {
  const sheet = hero('Cult of Tech', 7, { skills: [{ id: 'core.skill.knowledge-technology', ranks: 11 }] })
  expect(ability(sheet, 'Inspire Many')).toMatchObject({ rounds: 11, maxTargets: 6 })
  expect(ability(hero('Warlord', 10), 'Marshall Army')).toMatchObject({ rounds: 5, maxTargets: 12 })
  const raider = hero('Raider Ringleader', 8, { skills: [{ name: 'Intimidate', ranks: 11 }] })
  expect(ability(raider, 'Protection Through Fear').effects[0].value).toBe(5)
  expect(ability(raider, 'Rule Through Fear').effects.map(e => e.value)).toEqual([2, 2, 2])
})

test('Fallout PDF pp. 38–39 Herbal Master consumes one powder and enforces the patient limit per FALLOUT-32', () => {
  const actor = hero('Shaman', 10, { inventory: [{ name: 'Healing Powder', quantity: 2 }] })
  const patient = hero('Chieftain', 2, { id: 'patient' })
  const request = { id: ability(actor, 'Herbal Master').id, targets: [patient.id] }
  const { updated, others } = activateAbility(actor, [patient], request, { roll: () => 6 })
  expect(updated.inventory[0].quantity).toBe(1)
  expect(others[0].hp).toBe(16)
  expect(activateAbility(updated, others, request, {}).error).toContain('24')
  expect(ability(actor, 'Miracle')).toMatchObject({ effectDice: '3d6', cost: 1, limit: { period: 'week', uses: 1 } })
})

test('Fallout PDF pp. 40–44 restricts Healing Saliva and scales War Cry at level 7', () => {
  const actor = hero('Den Leader', 5)
  const patient = hero('Strong', 1, { id: 'patient', species: 'Human' })
  const saliva = ability(actor, 'Healing Saliva')
  expect(saliva.limit).toEqual({ period: 'day', uses: 5 })
  expect(activateAbility(actor, [patient], { id: saliva.id, targets: [patient.id] }, {}).error).toBeTruthy()
  expect(ability(hero('Hunter/Warrior', 7), 'War Cry')).toMatchObject({
    rounds: 3, limit: { period: 'combat', uses: 1 }, effects: [{ value: 4 }, { value: 4 }],
  })
})

test('Fallout PDF pp. 29–30 and 38–39 select one skill for Remember or Miracle and spend one AP', () => {
  const target = 'skill.bluff.check'
  const services = { choices: () => [{ target, label: 'Bluff' }], roll: ({ dice }) => dice === '3d6' ? 12 : 0 }
  for (const [actor, name, bonus] of [[hero('Old Ass Ghoul', 5), 'Remember', 5], [hero('Shaman', 10), 'Miracle', 12]]) {
    const request = { id: ability(actor, name).id, choice: target }
    const { updated } = activateAbility(actor, [], request, services)
    expect(updated.actionPoints).toBe(1)
    expect(updated.conditions[0].effects).toEqual([{ target, value: bonus, op: 'add' }])
    const after = consumeRoll(updated, [target])
    expect(after.conditions).toEqual([])
    if (name === 'Miracle') expect(activateAbility(after, [], request, services).error).toContain('week')
  }
})
