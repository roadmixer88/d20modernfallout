// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { resolveEvolutionary } from '../../../packages/rules/evolutionary.js'
import { mutationAttacks } from '../../../packages/rules/unarmed.js'
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { Combat } from './views/combat.jsx'

const actor = { ...sampleCharacter, id: 'mutant', created: true, species: 'Human', mutations: [], drawbacks: [], mutationPoints: 6,
  classes: [{ name: 'Evolutionary', levels: 4 }], hasTail: false, attacks: [], inventory: [],
  combat: [['Melee', '+8'], ['Grapple', '+4']], saves: [['Base Attack Bonus', '+6']],
  specialAbilities: [{ name: 'One Hander' }], talents: [], feats: [] }
const catalog = progressionCatalog(actor, listCampaignRules())

// D20 Future PDF pp. 206, 209. Buy one mutation and use both sheet attack panels.
test.each([['Fangs', 1, 'Piercing'], ['Tail', 1, 'Bludgeoning'], ['Tentacle', 6, 'Bludgeoning']])(
  '%s provides a repeatable natural melee attack', (name, cost, type) => {
    const grants = { errors: [], features: [], choices: [] }
    const features = { mutationPurchase: name + ' · ' + cost + ' MP' }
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
