// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { Combat } from './views/combat.jsx'
import { QuickAttacks } from './views/quick-attacks.jsx'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { improvisedAttack, meleeTrades, namedOptions } from '../../../packages/rules/attack-options.js'
import { activateAbility, advanceAbilities, consumeRoll } from '../../../packages/rules/activations.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { rollWithTraits } from '../../../packages/rules/special-rolls.js'

const hero = (...names) => ({ ...sampleCharacter, id: 'hero', feats: names.map(name => ({ name })) })
const profile = { name: 'Test', id: 'one', attackType: 'Ranged', weaponGroup: 'handgun', rateOfFire: 'S, A', rangeIncrementFeet: 20, damage: '2d6' }
const activate = (actor, id) => activateAbility(actor, [], { id: 'core.' + id, targets: [] }, {})

test('Fast Shot targets only eligible opponents within reach (Fallout p. 15, Core pp. 88, 140)', () => {
  const actor = { ...hero('Sunder'), specialAbilities: [{ name: 'Fast Shot' }] }
  const options = (object, item = profile, reach) =>
    namedOptions(actor, null, item, item.attackType, '2d6', { object, distance: 10 }, reach)
  expect(options('held')).toMatchObject({ heldBlocked: true, sunder: false, attack: [] })
  expect(options('carried')).toMatchObject({ heldBlocked: false, sunder: true, attack: [['Sunder', 4]] })
  expect(options('held', { name: 'Club', attackType: 'Melee' })).toMatchObject({ fastShot: false, sunder: true })
  expect(options('held', { name: 'Bow', attackType: 'Ranged', kind: 'bow', ammunition: 'Arrow' })).toMatchObject({ fastShot: false, sunder: true })
  expect(options('').fastShotBlock).toContain('5 ft')
  expect(options('', profile, 10).fastShotBlock).toBeUndefined()
})

test('Fast Shot grants one firearm roll across weapons, separate from ordinary opportunities', () => {
  let actor = { ...hero('Sunder', 'Combat Reflexes'), created: true, specialAbilities: [{ name: 'Fast Shot' }],
    attacks: [profile, { ...profile, id: 'two', name: 'Second' }], inventory: [], temporary: { DEX: 14 } }
  for (let i = 0; i < 3; i++) actor = activate(actor, 'opportunity').updated
  expect(activate(actor, 'opportunity').error).toContain('opportunity')
  saveCharacter(localStorage, actor)
  const sheet = render(<CharacterSheet />)
  changeValue(sheet.querySelector('#section'), 'combat')
  const byLabel = label => sheet.querySelector('[aria-label="' + label + '"]')
  const field = text => [...sheet.querySelectorAll('.attack-options label')].find(l => l.textContent.startsWith(text)).querySelector('input,select')
  changeValue(field('Distance'), '5')
  changeValue(field('Sunder'), 'held')
  expect(byLabel('Roll Test attack')).toBeNull()
  expect(byLabel('Roll Test damage')).toBeNull()
  changeValue(field('Sunder'), 'carried')
  expect(byLabel('Roll Test attack')).toBeTruthy()
  changeValue(field('Sunder'), '')
  click(byLabel('Fast Shot · Test'))
  expect(loadCharacter(localStorage).abilityUses).toMatchObject({ 'round:fast-shot': 1, 'round:opportunity': 3 })
  expect(byLabel('Fast Shot · Second').disabled).toBe(true)
  click([...sheet.querySelectorAll('button')].find(b => b.textContent === 'Next round'))
  changeValue(field('Distance'), '5')
  expect(byLabel('Fast Shot · Second').disabled).toBe(false)
})

test('Power Attack and Combat Expertise cap independently at BAB on the sheet (Core pp. 82, 87)', () => {
  const actor = hero('Power Attack', 'Combat Expertise')
  const onRoll = vi.fn()
  const root = render(<Combat character={actor} onRoll={onRoll} />)
  click(root.querySelector('.attack-options summary'))
  const trade = name => [...root.querySelectorAll('.attack-options label')]
    .find(label => label.textContent.startsWith(name)).querySelector('input')
  const power = trade('Power Attack')
  const expertise = trade('Combat Expertise')
  changeValue(power, '7')
  changeValue(expertise, '1')
  expect(meleeTrades(actor, { power: 7, expertise: 1 })).toMatchObject({ power: 2, expertise: 1 })
  click(root.querySelector('[aria-label="Roll Club attack"]'))
  click(root.querySelector('[aria-label="Roll Club damage"]'))
  expect(onRoll.mock.calls[0][0].modifier).toBe(1)
  expect(onRoll.mock.calls[1][0].modifier).toBe(4)
  expect(root.textContent).toContain('Combat Expertise')
})

test('range, modes and named features apply only to eligible rolls (Core pp. 81–84, 87, 167, Fallout pp. 19–20)', () => {
  const actor = hero('Point Blank Shot', 'Far Shot', 'Double Tap', 'Burst Fire', 'Steady Arm', 'Precise Shot', 'Skip Shot', 'Sharpshooter')
  const options = patch => namedOptions(actor, null, profile, 'Ranged', '2d6', { item: 'one', ...patch })
  expect(options({ distance: 30, intoMelee: true, mode: 'Burst Fire' })).toMatchObject({
    attack: [['Burst Fire', -2], ['Point Blank Shot', 1], ['Range penalty', -2], ['Precise Shot', 0]],
    damage: [['Point Blank Shot', 1]], extraDice: '2d6', increment: 30 })
  expect(options({ distance: 180 }).attack).toEqual([['Range penalty', -12], ['Sharpshooter', 1]])
  expect(options({ distance: 301 }).beyond).toBe(true)
  expect(options({ mode: 'Double Tap' }).extraDice).toBe('1d6')
  expect(options({ mode: 'Skip Shot' }).dice).toBe('1d6')
  expect(options({ item: 'two', mode: 'Double Tap' }).extraDice).toBeUndefined()
})

test('Smart Weapon and Weapon Finesse substitute once and never affect damage (Core pp. 90, 177)', () => {
  const actor = { ...hero('Weapon Finesse (Club)'), temporary: { DEX: 16, INT: 20 },
    specialAbilities: [{ name: 'Smart Weapon', option: 'Club' }] }
  const options = ability => namedOptions(actor, null, actor.attacks[0], 'Melee', '1d6', { ability })
  expect(options().attack).toEqual([['Smart Weapon (INT)', 3]])
  expect(options('Weapon Finesse (DEX)').attack).toEqual([['Weapon Finesse (DEX)', 1]])
  expect(options('').attack).toEqual([])
  expect(options().damage).toEqual([])
})

test('Critical Strike confirms both Heavy Handed checks and doubles static damage (Core p. 167, FALLOUT-41)', () => {
  const actor = { ...hero(), classes: [{ id: 'core.class.soldier', name: 'Soldier', levels: 10 }],
    specialAbilities: [{ name: 'Weapon Specialization', option: 'Club', classId: 'core.class.soldier' }, { name: 'Heavy Handed' }] }
  const onRoll = vi.fn(spec => spec.onNatural?.(19))
  const sheet = render(<QuickAttacks character={actor} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Club attack"]'))
  expect(sheet.textContent).toContain('Critical Strike · critical on hit')
  click(sheet.querySelector('[aria-label="Roll Club damage"]'))
  expect(onRoll.mock.lastCall[0]).toMatchObject({ dice: '2d6', critical: true, modifier: 16 })
})

test('FALLOUT-04 and 40 keep the low critical dice and exclude separately rolled extras from scaling', () => {
  const values = [0, .99, .5, .25]
  const actor = { specialAbilities: [{ name: 'Finesse' }] }
  const result = rollWithTraits(actor, { dice: '2d6', critical: true, multiplier: 1.5, copies: 2,
    rows: [['Bonus die', 5, { extraDice: '1d6' }]], modifier: 9 }, () => values.shift())
  expect(result.roll.dice).toEqual([1, 2])
  expect(result.roll.total).toBe(13)
})

test('Opportunist, Agile Riposte and ordinary opportunities share a round budget (Core pp. 24, 78, 82)', () => {
  const actor = { ...hero('Combat Reflexes', 'Agile Riposte'), talents: [{ name: 'Opportunist' }], temporary: { DEX: 14 } }
  const first = activate(actor, 'opportunist').updated
  const ended = { ...first, conditions: [] }
  expect(activate(ended, 'opportunist').error).toMatch(/uses left/)
  const second = activate(ended, 'agile-riposte').updated
  const third = activate(second, 'opportunity').updated
  expect(activate(third, 'opportunity').error).toMatch(/opportunity/)
  expect(activate(advanceAbilities(third, { type: 'round' }).updated, 'opportunist').updated).toBeTruthy()
})

test('improvised damage follows size and class without changing hand use (Core pp. 110, 172)', () => {
  const actor = hero()
  const species = { size: 'medium' }
  const item = improvisedAttack(actor, species, 'Large')
  expect(item).toMatchObject({ twoHanded: true, damage: '1d6' })
  expect(namedOptions(actor, null, item, 'Melee', item.damage).attack).toEqual([['Improvised', -4]])
  expect(improvisedAttack(actor, species, 'Huge')).toBeNull()
  actor.classes = [{ name: 'Infiltrator', levels: 7 }]
  const improved = improvisedAttack(actor, species, 'Medium')
  expect(improved).toMatchObject({ twoHanded: false, damage: '1d6' })
  expect(namedOptions(actor, null, improved, 'Melee', improved.damage).attack).toEqual([])
})

test.each([['Human', true, 12, false], ['Deathclaw', false, 12, false], ['Deathclaw', true, 1, false], ['Deathclaw', true, 12, true]])(
  'FALLOUT-08 Rabid without Cleave for species %s with trait %s and natural %i', (species, trait, die, eligible) => {
    const actor = { ...hero(), species, specialAbilities: trait ? ['Rabid'] : [], inventory: [], attacks: [] }
    const onRoll = vi.fn(spec => spec.onNatural?.(die))
    const sheet = render(<QuickAttacks character={actor} onRoll={onRoll} />)
    click(sheet.querySelector('[aria-label="Roll Primary · Unarmed strike attack 1"]'))
    click(sheet.querySelector('[aria-label="Roll Primary · Unarmed strike damage"]'))
    expect(sheet.textContent.includes('Rabid ·')).toBe(eligible)
  })

test.each(['Cleave', 'Great Cleave'])('FALLOUT-08 Rabid and %s share one follow-up per hit, including chained kills', feat => {
  const actor = { ...hero(feat), species: 'Deathclaw', specialAbilities: [{ name: 'Rabid' }],
    created: true, attacks: [], inventory: [], combat: [['Melee', '+8']], saves: [['Base Attack Bonus', '+6']] }
  const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
  try {
    saveCharacter(localStorage, actor)
    const sheet = render(<CharacterSheet />)
    const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent.startsWith(label + ' ·'))
    const roll = label => click(sheet.querySelector('[aria-label="Roll Primary · Unarmed strike ' + label + '"]'))
    roll('attack 2')
    expect(button('Rabid')).toBeUndefined()
    roll('damage')
    expect(button(feat)).toBeTruthy()
    expect(button('Rabid')).toBeTruthy()
    click(button('Rabid'))
    expect(sheet.querySelector('.roll-entry').textContent).toContain('Result 19Rabid') // 11 + 8, not 11 + 3
    expect(button(feat)).toBeUndefined()
    expect(button('Rabid')).toBeUndefined()
    roll('damage')
    expect(button('Rabid')).toBeTruthy()
    click(button('Rabid'))
    expect(button(feat)).toBeUndefined()
    roll('damage')
    click(button(feat))
    expect(button('Rabid')).toBeUndefined()
    roll('damage')
    expect(Boolean(button(feat))).toBe(feat === 'Great Cleave')
    expect(button('Rabid')).toBeTruthy()
    render(<CharacterSheet key="reload" />)
    expect(button('Rabid')).toBeUndefined()
    expect(Boolean(loadCharacter(localStorage).abilityUses?.['round:cleave'])).toBe(feat === 'Cleave')
  } finally { random.mockRestore() }
})

test('Cleave offers the same attack after damage and respects the spent round (CORE-11)', () => {
  const actor = hero('Cleave')
  const onRoll = vi.fn(spec => spec.onNatural?.(13))
  const sheet = render(<QuickAttacks character={actor} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Club attack"]'))
  click(sheet.querySelector('[aria-label="Roll Club damage"]'))
  const cleave = () => [...sheet.querySelectorAll('button')].find(b => b.textContent.includes('Cleave'))
  click(cleave())
  expect(onRoll.mock.lastCall[0]).toMatchObject({ label: 'Cleave', modifier: 4, cleave: true })
  click(sheet.querySelector('[aria-label="Roll Club damage"]'))
  render(<QuickAttacks character={{ ...actor, abilityUses: { 'round:cleave': 1 } }} onRoll={onRoll} />)
  expect(cleave()).toBeUndefined()
})

test('Drive-By Attack cancels vehicle speed on attacks (Core pp. 83, 157)', () => {
  const onRoll = vi.fn()
  const show = actor => render(<QuickAttacks character={actor} onRoll={onRoll}
    combatChoices={{ speed: 'Highway' }} onCombatChange={vi.fn()} />)
  for (const actor of [hero(), hero('Drive-By Attack')]) {
    click(show(actor).querySelector('[aria-label="Roll Club attack"]'))
  }
  expect(onRoll.mock.calls.map(([roll]) => roll.modifier)).toEqual([2, 4])
})

test('Fallout class effects use the current item, armor and class tier (PDF pp. 31–32, 40–42, 45)', () => {
  const actor = { ...hero('Burst Fire'), classes: [{ name: 'Scourge of the Wastes', levels: 7 }] }
  expect(namedOptions(actor, null, profile, 'Ranged', '2d6', { item: 'one', mode: 'Burst Fire' }).attack)
    .toEqual([['Burst Fire', -2]])
  const simple = { ...profile, proficiency: 'Simple Weapons Proficiency' }
  actor.classes = [{ name: 'Hunter/Warrior', levels: 10 }]
  expect(namedOptions(actor, null, simple, 'Ranged', '2d6').attack).toEqual([['Warrior’s Heart', 3]])
  expect(namedOptions(actor, { category: 'medium' }, simple, 'Ranged', '2d6').attack).toEqual([])
  actor.classes = [{ name: 'Enclave Enhanced Deathclaw', levels: 5 }]
  expect(namedOptions(actor, null, actor.attacks[0], 'Melee', '1d6').threat).toBe(19)
})

test('Scourge reuses the original attack after a qualifying drop (Fallout pp. 31–32)', () => {
  const actor = { ...hero(), attacks: [profile], inventory: [], classes: [{ name: 'Scourge of the Wastes', levels: 10 }] }
  const onRoll = vi.fn(spec => spec.onNatural?.(11))
  const page = render(<QuickAttacks character={actor} onRoll={onRoll} />)
  click(page.querySelector('[aria-label="Roll Test attack"]'))
  click(page.querySelector('[aria-label="Roll Test damage"]'))
  click([...page.querySelectorAll('button')].find(b => b.textContent.includes('Scourge')))
  expect(onRoll.mock.lastCall[0]).toMatchObject({ label: 'Scourge', scourge: true, modifier: onRoll.mock.calls[0][0].modifier })
})

test('Dead Aim waits for a ranged attack and Flying Kick waits for unarmed damage (Core pp. 83, 168)', () => {
  const actor = { ...hero('Dead Aim'), classes: [{ name: 'Martial Artist', levels: 2 }] }
  const updated = activate(activate(actor, 'dead-aim').updated, 'flying-kick').updated
  const after = consumeRoll(updated, ['damage.melee.roll', 'attack.melee.roll'])
  expect(conditionTotal(after, 'attack.ranged.roll')).toBe(2)
  expect(conditionTotal(after, 'damage.named.unarmed.roll')).toBe(2)
  expect(consumeRoll(after, ['damage.named.unarmed.roll', 'attack.ranged.roll']).conditions).toEqual([])
})
