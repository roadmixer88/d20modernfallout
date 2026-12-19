// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { startingSpecies } from '../../../packages/compendium/character-creation.js'
import { improvisedAttack } from '../../../packages/rules/attack-options.js'
import { equipmentLoadout } from './equipment.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { namedAttacks } from './views/attack-profiles.jsx'
import { Combat } from './views/combat.jsx'

const mutant = startingSpecies.find(s => s.name === 'Super Mutant')
const hero = { ...sampleCharacter, species: mutant.name, inventory: [], attacks: [] }

test('Super Mutant weapon minimums apply to saved equipment and condition options (Fallout PDF pp. 13–14)', () => {
  const inventory = ['Medium Bolt-Action Hunting Rifle', 'Large Bolt-Action Hunting Rifle',
    'Large Pipe Automatic Rifle', 'Knife', 'Club'].map((name, i) => ({ name, id: String(i), quantity: 1 }))
  const actor = { ...hero, inventory, equipped: { weaponIds: inventory.map(item => item.id) } }
  const { weapons } = equipmentLoadout(actor)
  expect(weapons.map(w => w.equipped)).toEqual([false, true, true, false, true])
  expect(weapons[0].blocked).toContain('Large')
  expect(weapons[3].blocked).toContain('Medium')
  expect(namedAttacks(actor, mutant, weapons, true).map(a => a.name))
    .toEqual(['Large Bolt-Action Hunting Rifle', 'Large Pipe Automatic Rifle', 'Club'])
})

test('the sheet checks legacy weapon details and applies the higher size minimum when throwing', () => {
  const attacks = ['Small', 'Medium'].map(size => ({ id: size, name: size + ' tool', damage: '1d6',
    details: [['Size', size], ['Range', 'Melee']] }))
  const root = render(<Combat character={{ ...hero, attacks }} onRoll={vi.fn()} />)
  expect(root.textContent).toContain('Medium tool')
  expect(root.textContent).not.toContain('Small tool')
  const selector = [...root.querySelectorAll('select')].find(el => el.parentElement.textContent.includes('Improvised attack'))
  const sizes = () => [...selector.options].map(o => o.value)
  expect(sizes()).toEqual(['', 'Medium', 'Large', 'Huge'])
  changeValue(selector, 'Medium')
  const thrown = [...root.querySelectorAll('input')].find(el => el.parentElement.textContent.includes('Thrown'))
  expect(thrown.disabled).toBe(true)
  expect(improvisedAttack(hero, mutant, 'Medium', true)).toBeNull()
  changeValue(selector, 'Large')
  click(thrown)
  expect(root.querySelector('#attack-setup summary').textContent).toContain('Thrown improvised · Large')
  expect(sizes()).toEqual(['', 'Large', 'Huge'])
  expect(root.textContent).toContain('Improvised (Large)')
  changeValue(selector, '')
  changeValue(selector, 'Medium')
  expect(root.textContent).toContain('Improvised (Medium)')
})

test('Deathclaws retain their natural attacks without standalone or improvised weapons (Fallout PDF p. 9)', () => {
  const species = startingSpecies.find(s => s.name === 'Deathclaw')
  const actor = { ...hero, species: species.name, attacks: [{ id: 'club', name: 'Club' }], combatChoices: { size: 'Large' } }
  expect(namedAttacks(actor, species, []).map(a => a.name)).toEqual(['Claw or bite', 'Gore', 'Slam'])
})
