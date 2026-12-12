// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Skills } from './skills.jsx'
import { skillCheck } from '../../../../packages/rules/skill-check.js'

test('exposes labeled search, filters and advancement rank caps', () => {
  const onSearch = vi.fn()
  const onFilter = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onSearch={onSearch} onFilter={onFilter} />)
  const [search, filter] = [...sheet.querySelectorAll('label')].map(label => label.control)
  changeValue(search, 'Search')
  changeValue(filter, 'armor')
  expect(onSearch).toHaveBeenCalledWith('Search')
  expect(onFilter).toHaveBeenCalledWith('armor')
  expect(sheet.textContent).toContain('Class 6 / Cross-class 3')
})

test('counts supplied effects once and explains typed effects excluded from the modifier', () => {
  expect(skillCheck({ ranks: 2, abilityMod: '+0', total: '+4', modifiers: [['Equipment', '+2']] },
    [{ source: 'Weather', amount: -1 }]).total).toBe('+3')

  const check = skillCheck({
    ranks: 1.5,
    abilityMod: '+0',
    modifiers: [
      { source: 'Training', amount: 2, type: 'competence' },
      { source: 'Practice', amount: 1, type: 'competence' },
      { source: 'Guide', amount: 3, type: 'circumstance', applies: false },
      { source: 'Injury', amount: -1, type: 'competence' },
    ],
  }, [{ source: 'Weather', amount: -1 }])
  expect(check.total).toBe('+1')
  expect(check.rows[1][1]).toContain('Another bonus of this type applies')
  expect(check.rows[2][1]).toContain('Does not apply to this check')
  expect(check.rows[3][1]).toBe('−1 · competence')
  expect(check.rollRows).toEqual([['Ranks', 1], ['Ability modifier', 0], ['Training', 2], ['Injury', -1], ['Weather', -1]])
})

test('uses temporary scores and manual modifiers while honoring untrained restrictions', () => {
  const onRoll = vi.fn()
  const character = {
    ...sampleCharacter,
    temporary: { INT: 16 },
    skillModifiers: { 'core.skill.search': [{ source: 'Smoke', amount: -2 }] },
  }
  const sheet = render(<Skills character={character} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Search"]'))
  expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({
    modifier: '+5', rows: [['Ranks', 4], ['INT modifier', 2], ['Temporary Intelligence score', 1], ['Smoke', -2]],
  }))
  click(sheet.querySelector('[aria-label="Roll Knowledge (INT check)"]'))
  expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({ modifier: 3 }))
  expect(sheet.querySelector('[aria-label="Roll Repair (jury-rig)"]')).not.toBeNull()
  expect(sheet.querySelector('[aria-label="Roll Sleight of Hand"]')).toBeNull()
})

test('adds ordinary armor penalties to affected skills and only to fast mounting or dismounting for Ride', () => {
  const onRoll = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onRoll={onRoll}
    activeArmor={{ name: 'Metal Armor', armorPenalty: -5, proficient: false }} />)
  click(sheet.querySelector('[aria-label="Roll Tumble"]'))
  click(sheet.querySelector('[aria-label="Roll Ride"]'))
  click(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]'))
  expect(onRoll.mock.calls.map(([roll]) => roll.modifier)).toEqual(['−2', '+2', '−3'])
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({
    rows: expect.arrayContaining([['Armor penalty (Metal Armor)', -5]]),
  }))
})

test('combines powered armor score penalties with its movement penalty, including Ride', () => {
  const onRoll = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onRoll={onRoll}
    activeArmor={{ name: 'Power Armor', armorPenalty: -4, proficient: false, powered: true, abilityScorePenalty: -4 }} />)
  click(sheet.querySelector('[aria-label="Roll Ride"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '−4', rows: [
    ['Ranks', 0], ['DEX modifier', 2], ['Power Armor (Dexterity score)', -2], ['Armor penalty (Power Armor)', -4],
  ] }))
  expect(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]')).toBeNull()
  render(<Skills character={sampleCharacter} onRoll={onRoll}
    activeArmor={{ name: 'Power Armor', armorPenalty: -6, proficient: true, powered: true }} />)
  click(sheet.querySelector('[aria-label="Roll Ride"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+2' }))
  expect(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]')).toBeNull()
})

test('applies Chamelion to Hide and keeps Berry Mentats Spot scoped to eligible targets', () => {
  const onRoll = vi.fn()
  const character = { ...sampleCharacter, conditions: [
    { name: 'Chamelion', effects: [{ op: 'add', target: 'skill.hide.check', value: 4, bonusType: 'competence' }] },
    { name: 'Berry Mentats', effects: [
      { op: 'add', target: 'ability.intelligence.score', value: 2 },
      { op: 'add', target: 'skill.check', value: 2, scope: { skill: 'spot', target: 'living creature', maxDistanceFeet: 30, excludesTotalCover: true } },
    ] },
  ] }
  const sheet = render(<Skills character={character} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Hide"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+6', rows: expect.arrayContaining([['Chamelion', 4]]) }))
  click(sheet.querySelector('[aria-label="Roll Search"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+7' }))
  click(sheet.querySelector('[aria-label="Roll Spot"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+0' }))
  click(sheet.querySelector('[aria-label="Roll Spot (living creature within 30 ft)"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+2' }))
})

test('preserves fractional ranks and combines text search with training and armor flags', () => {
  const sheet = render(<Skills character={sampleCharacter} query="  SURVIVAL " />)
  expect(sheet.querySelector('summary strong').textContent).toBe('1.5 ranks · +1')
  expect(sheet.querySelector('[role="status"]').textContent).toBe('1 skill found.')
  render(<Skills character={sampleCharacter} filter="trained" />)
  expect([...sheet.querySelectorAll('summary span')].map(node => node.textContent)).toContain('Tumble')
  render(<Skills character={sampleCharacter} filter="armor" />)
  expect([...sheet.querySelectorAll('details')].find(row => row.querySelector('summary span').textContent === 'Tumble')
    .textContent).toContain('May apply')
  render(<Skills character={sampleCharacter} query="search" filter="trained" />)
  expect(sheet.textContent).toContain('No skills match.')
})
