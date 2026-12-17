// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { defenseSituation } from '../../../packages/rules/defense.js'
import { supplementActivations } from '../../../packages/rules/supplement-activations.js'
import { defenseTotal } from './defense.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { DefenseContext } from './views/defense-context.jsx'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter, loadCharacter } from './character-storage.js'

const named = (...names) => names.map(name => ({ name }))
const hero = { ...sampleCharacter, talents: [], conditions: [],
  feats: named('Dodge', 'Defensive Martial Arts', 'Combat Expertise', 'Mobility', 'Vehicle Dodge', 'Elusive Target', 'Unbalance Opponent') }
const stat = hero.play.find(([name]) => name === 'Defense')
const defense = (context, sheet = hero, armor) => defenseTotal(sheet, stat, armor, context)[1]

test('saved mutations and drawbacks affect Overview without rewriting recorded values', () => {
  saveCharacter(localStorage, { ...hero, created: true, id: 'mutation-fixture',
    mutations: [{ name: 'Thick Hide' }], drawbacks: [{ name: 'Frailty' }] })
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  const panel = root.querySelector('.defense-context').closest('details')
  expect(panel.textContent).toContain('Thick Hide')
  click(root.querySelector('[aria-label="Roll Fortitude"]'))
  expect(root.querySelector('.roll-history').textContent).toContain('Frailty')
  const saved = loadCharacter(localStorage)
  expect(saved.play.find(([name]) => name === 'Defense')).toEqual(stat)
  expect(saved.saves.find(([name]) => name === 'Fortitude')[1]).toBe('+4')
})

test('Overview and Combat share incoming attack choices without changing stored Defense', () => {
  saveCharacter(localStorage, { ...hero, created: true, id: 'defense-fixture' })
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  const panel = () => root.querySelector('.defense-context').closest('details')
  const summary = () => panel().querySelector('summary')
  const initial = Number(summary().querySelector('strong').textContent)
  click(summary())
  click([...panel().querySelectorAll('label')].find(item => item.textContent.includes('designated Dodge')).querySelector('input'))
  expect(Number(summary().querySelector('strong').textContent)).toBe(initial + 1)
  changeValue(root.querySelector('#section'), 'combat')
  expect(Number(summary().querySelector('strong').textContent)).toBe(initial + 1)
  click(summary())
  changeValue(panel().querySelector('select'), 'ranged')
  changeValue(root.querySelector('#section'), 'overview')
  expect(summary().textContent).toBe('Defense vs. ranged' + initial)
  expect(loadCharacter(localStorage).play.find(([name]) => name === 'Defense')).toEqual(stat)
})

test('incoming attack settings show situational Defense and separate enemy modifiers (Core PDF pp. 83, 87, 145)', () => {
  const root = render(<DefenseContext character={hero} expertise={2} />)
  const toggle = label => click(Array.from(root.querySelectorAll('label')).find(item => item.textContent.includes(label)).querySelector('input'))
  const result = () => root.querySelector('[role="status"]').textContent
  expect(result()).toBe('Defense 18')
  toggle('designated Dodge')
  toggle('Opportunity attack')
  toggle('Enemies flank')
  expect(result()).toBe('Defense 23 · Enemy attack +2')
  changeValue(root.querySelector('select'), 'ranged')
  toggle('Another enemy')
  expect(result()).toMatch(/Defense 18 · Enemy attack .8/)
  toggle('Precise Shot')
  expect(result()).toMatch(/Defense 18 · Enemy attack .4/)
  toggle('Flat-footed')
  expect(result()).toMatch(/Defense 13 · Enemy attack .4/)
  click(root.querySelector('button'))
  expect(result()).toBe('Defense 18')
  expect(defense()).toBe(15)
})

test('Uncanny Dodge respects immobilization, typed dodge effects, armor cap and flanking immunity (Core pp. 24, 133, 145)', () => {
  const sheet = { ...hero, talents: named('Uncanny Dodge 1', 'Uncanny Dodge 2'),
    conditions: [{ name: 'Tactical Aid', effects: [{ target: 'defense.total', op: 'add', value: 2, bonusType: 'dodge' }] }] }
  const armor = { name: 'Armor', equipmentBonus: 5, maxDexBonus: 1 }
  const options = { flatFooted: true, flanked: true, dodge: true, expertise: 5 }
  expect(defense(options, sheet, armor)).toBe(24)
  expect(defense({ ...options, touch: true }, sheet, armor)).toBe(19)
  expect(defense({ ...options, position: 'Immobilized' }, sheet, armor)).toBe(17)
  expect(defense({ ...options, position: 'Pinned' }, sheet, armor)).toBe(8)
  expect(defense({ hidden: true }, sheet)).toBe(18)
  expect(defense({ hidden: true })).toBe(13)
  expect(defenseSituation(sheet, options).attack[0][1]).toBe(0)
  expect(defenseSituation(hero, { ...options, ranged: true }).attack).toEqual([])
  expect(defense({ flatFooted: true }, { ...hero, temporary: { DEX: 8 } })).toBe(12)
})

test('Fortune’s Favor replaces only Dodge, retaining other dodge bonuses (Future p. 31, FUTURE-19)', () => {
  const sheet = { ...hero, classes: [{ name: 'Swindler', levels: 7 }] }
  const ability = supplementActivations(sheet).find(entry => entry.name === 'Fortune’s Favor')
  const options = { dodge: true, moving: true, vehicle: true }
  expect(defense(options, sheet)).toBe(22)
  const active = { ...sheet, conditions: [{ kind: 'ability', name: ability.name, sourceId: ability.id,
    effects: ability.effects.map(effect => ({ ...effect, op: 'add' })) }] }
  expect(defense(options, active)).toBe(25)
  expect(defense({ ...options, flatFooted: true }, active)).toBe(17)
})

test('Smart Defense uses temporary INT, loses only a positive bonus and restores on recovery (Core PDF p. 177)', () => {
  const scientist = { ...hero, classes: [{ name: 'Field Scientist', levels: 1 }], temporary: { INT: 18 } }
  const promoted = ['Defense', 17, [...stat[2], ['Smart Defense', '+2']]]
  expect(defenseTotal(scientist, promoted)[1]).toBe(19)
  expect(defenseTotal(scientist, promoted, undefined, { flatFooted: true })[1]).toBe(13)
  expect(defenseTotal({ ...scientist, temporary: { INT: 8 } }, promoted)[1]).toBe(15)
  expect(promoted[1]).toBe(17)
})

test('posture and Unbalance Opponent keep enemy and player math separate (Core pp. 89–90, 145, Fallout p. 46)', () => {
  expect(defense({ position: 'Prone' })).toBe(12)
  expect(defense({ position: 'Prone', ranged: true })).toBe(19)
  expect(defense({ position: 'Running', ranged: true })).toBe(15)
  expect(defense({ position: 'Running' })).toBe(13)
  expect(defenseSituation(hero, { unbalance: true, strength: '+3' }).attack).toEqual([['Unbalance Opponent', -3]])
  expect(defenseSituation(hero, { unbalance: true, strength: -1 }).attack).toEqual([])
})
