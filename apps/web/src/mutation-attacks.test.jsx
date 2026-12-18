// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { resolveEvolutionary } from '../../../packages/rules/evolutionary.js'
import { mutationAttacks } from '../../../packages/rules/unarmed.js'
import { availableAbilities, blocked } from '../../../packages/rules/activations.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { Combat } from './views/combat.jsx'

const actor = { ...sampleCharacter, id: 'mutant', created: true, species: 'Human', mutations: [], drawbacks: [], mutationPoints: 6,
  classes: [{ name: 'Evolutionary', levels: 4 }], hasTail: false, attacks: [], inventory: [],
  combat: [['Melee', '+8'], ['Grapple', '+4']], saves: [['Base Attack Bonus', '+6']],
  specialAbilities: [{ name: 'One Hander' }], talents: [], feats: [] }
const catalog = progressionCatalog(actor, listCampaignRules())

// D20 Future PDF pp. 206, 209. Buy one mutation and use both sheet attack panels.
test.each([['Fangs', 1, 'Piercing'], ['Tail', 1, 'Bludgeoning'], ['Tentacle', 6, 'Bludgeoning'],
  ['Claws', 1, 'Slashing'], ['Great Horns', 1, 'Piercing'], ['Stinger', 4, 'Piercing']])(
  '%s provides a repeatable natural melee attack', (name, cost, type) => {
    const grants = { errors: [], features: [], choices: [] }
    const features = { mutationPurchase: name + ' · ' + cost + ' MP' }
    if (name === 'Great Horns') features['mutationPurchase-shape'] = 'Pointed'
    const updated = resolveEvolutionary(actor, grants, { features }, catalog)
    expect(grants.errors).toEqual([])
    saveCharacter(localStorage, { ...actor, ...updated })
    const root = render(<CharacterSheet />)
    const roll = label => root.querySelector('[aria-label="Roll ' + label + '"]')
    expect(roll(name + ' attack').textContent).toContain('+8')
    expect(roll(name + ' damage').textContent).toContain('1d6+2')
    expect(roll('Primary · ' + name + ' attack 2').textContent).toContain('+3')
    click(roll(name + ' attack'))
    expect(root.querySelector('.roll-entry').textContent).toContain(name + ' attack')
    changeValue(root.querySelector('#section'), 'combat')
    click(roll(name + ' damage'))
    expect(root.querySelector('.roll-entry').textContent).toContain('1d6')
    expect(root.textContent).toContain(type)
    const distance = [...root.querySelectorAll('.attack-options label')].find(l => l.textContent.startsWith('Distance'))
    changeValue(distance.querySelector('input'), '10')
    expect(Boolean(roll(name + ' attack'))).toBe(name === 'Tentacle')
    changeValue(distance.querySelector('input'), '11')
    expect(roll(name + ' attack')).toBeNull()
  })

test.each([['small', '1d4'], ['medium', '1d6'], ['large', '1d8']])('mutation damage at %s size', (size, die) => {
  const attacks = mutationAttacks({ mutations: ['Tail', 'Fangs', 'Tentacle'] }, { size })
  expect(attacks.map(item => item.damage)).toEqual([die, die, die])
  expect(mutationAttacks({ mutations: ['Prehensile Tail'] }, { size })).toEqual([])
})

test.each([
  [['Tentacle'], [], 8],
  [['Tentacle', 'Extra Arms'], [], 8],
  [['Tentacle'], [{ name: 'Tentacle', effects: [{ op: 'add', target: 'attack.grapple.roll', value: 4 }] }], 8],
  [[], [], 4],
])('Grapple applies the highest mutation bonus once for %j', (mutations, conditions, expected) => {
  const onRoll = vi.fn()
  const root = render(<Combat character={{ ...actor, mutations, conditions }} onRoll={onRoll} />)
  click(root.querySelector('[aria-label="Roll Grapple attack"]'))
  expect(onRoll.mock.calls[0][0].modifier).toBe(expected)
})

// Future pp. 204–210, Apocalypse pp. 95–96. Check the normal Gear-free player path.
function combatFixture(fields) {
  saveCharacter(localStorage, { ...actor, ...fields })
  const root = render(<CharacterSheet />)
  const roll = name => root.querySelector('[aria-label="Roll ' + name + '"]')
  const button = text => [...root.querySelectorAll('button')].find(b => b.textContent === text)
  return { root, roll, button }
}

test('490a-M2 natural attack choices and Tail versus Stinger', () => {
  const { roll, button } = combatFixture({ mutations: ['Tail', 'Stinger'] })
  click(roll('Tail attack'))
  expect(roll('Stinger attack')?.disabled).toBe(true)
  click(button('Next round'))
  expect(roll('Stinger attack').disabled).toBe(false)
  click(roll('Stinger attack'))
  expect(roll('Tail attack').disabled).toBe(true)
  const profile = option => mutationAttacks({ mutations: [{ name: 'Great Horns', option }] }, { size: 'medium' })[0]
  expect(profile('Pointed').details).toContainEqual(['Damage type', 'Piercing'])
  expect(profile('Curved').details).toContainEqual(['Damage type', 'Bludgeoning'])
  expect(mutationAttacks({ mutations: ['Claws'] })[0].details).toContainEqual(['Damage type', 'Slashing'])
})

test('490a-M3 focused venom modifies the target save but leaves the bite attack alone', () => {
  const { root, roll } = combatFixture({ level: 8, mutations: ['Fangs', 'Venomous Bite'],
    specialAbilities: [{ name: 'Development', development: 'Focus Mutation', mutation: 'Venomous Bite' }] })
  expect(root.textContent).toContain('Venomous Bite · Fortitude DC 16')
  expect(roll('Fangs attack').textContent).toContain('+8')
})

test('490a-M3 Fangs includes selected developments and the separate acid die', () => {
  const specialAbilities = ['Focus Mutation', 'Damaging Mutation'].map(development =>
    ({ name: 'Development', development, mutation: 'Fangs' }))
  const { roll, root } = combatFixture({ mutations: ['Fangs', 'Acidic Saliva'], specialAbilities })
  expect(roll('Fangs attack').textContent).toContain('+9')
  expect(roll('Primary · Fangs attack 2').textContent).toContain('+4')
  click(roll('Fangs damage'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Acidic Saliva (1d4')
  expect(root.querySelector('.roll-entry').textContent).toContain('Damaging Mutation (1d6')
})

test('490a-M6 Improved Knockout Punch triples only the first full-attack hit', () => {
  const feats = ['Brawl', 'Knockout Punch', 'Improved Knockout Punch'].map(name => ({ name }))
  const { root, roll } = combatFixture({ feats })
  click([...root.querySelectorAll('.unarmed-strike label')].find(l => l.textContent.includes('flat-footed')).querySelector('input'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
  try {
    for (const i of [1, 2]) {
      click(roll('Primary · Unarmed strike attack ' + i))
      click(roll('Primary · Unarmed strike damage'))
      expect(root.querySelector('.roll-entry').textContent).toContain(i === 1 ? '3d6' : '1d6')
    }
  } finally { random.mockRestore() }
})

test('490a-H5 disabled hero reserves one attack and finishes once after damage', () => {
  const { root, roll, button } = combatFixture({ hp: 0, mutations: ['Fangs'] })
  expect(roll('Primary · Fangs attack 2')).toBeNull()
  click(roll('Fangs attack'))
  expect(roll('Fangs attack').disabled).toBe(true)
  click(roll('Fangs damage'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Fangs damage')
  click(button('Finish attack · −1 HP'))
  expect(loadCharacter(localStorage).hp).toBe(-1)
  click(button('Next round'))
  expect(loadCharacter(localStorage).hp).toBe(-1)
})

test('490a-H5 disabled hero cannot use full-round activation even before an attack', () => {
  const sheet = { ...actor, hp: 0, talents: [{ name: 'Extreme Effort' }] }
  const effort = availableAbilities(sheet).find(item => item.id === 'core.extreme-effort')
  expect(blocked(sheet, effort, [sheet])).toContain('full-round')
  const healthy = { ...sheet, hp: 2 }
  expect(blocked(healthy, effort, [healthy])).toBeFalsy()
})

test('490a-H5 pending Remain Conscious attack survives reload and costs HP on advance', () => {
  click(combatFixture({ hp: -2, talents: [{ name: 'Remain Conscious' }] }).roll('Unarmed attack'))
  const root = render(<CharacterSheet key="reload" />)
  expect(root.querySelector('[aria-label="Roll Unarmed attack"]').disabled).toBe(true)
  click([...root.querySelectorAll('button')].find(b => b.textContent === 'Next round'))
  expect(loadCharacter(localStorage).hp).toBe(-3)
  expect(root.querySelector('[aria-label="Roll Unarmed attack"]').disabled).toBe(false)
})

test('490a-H5 disabled move costs no HP, strenuous action costs one, and confirmation spends no second action', () => {
  const { roll, button } = combatFixture({ hp: 0, talents: [{ name: 'Remain Conscious' }] })
  click(button('Finish move'))
  expect(loadCharacter(localStorage).hp).toBe(0)
  expect(roll('Unarmed attack')).toBeNull()
  click(button('Next round'))
  click(button('Finish strenuous action · −1 HP'))
  expect(loadCharacter(localStorage).hp).toBe(-1)
  click(button('Next round'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(roll('Unarmed attack'))
    click(roll('Unarmed critical confirmation'))
    click(roll('Unarmed damage'))
    click(button('Finish attack · −1 HP'))
    expect(loadCharacter(localStorage).hp).toBe(-2)
  } finally { random.mockRestore() }
})
