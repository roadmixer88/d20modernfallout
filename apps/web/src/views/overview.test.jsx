// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Overview } from './overview.jsx'
import { addictionEvent, changeConditions, endDose } from '../../../../packages/rules/chem-effects.js'

function statRow(sheet, label) {
  return [...sheet.querySelectorAll('.overview-row-summary')].find(node =>
    [...node.querySelectorAll('span')].some(span => span.textContent === label))
}

test('shows the applied HP delta at the level floor and reverses it once on expiry', () => {
  const original = { ...sampleCharacter, hp: 2, play: [['Max HP', 5]] }
  const penalty = { name: 'Fatigue', id: 'fatigue', effects: [
    { op: 'add', target: 'ability.constitution.score', value: -4 },
  ] }
  const active = { ...original, ...changeConditions(original, [penalty]) }
  expect(active.hp).toBe(0)
  const sheet = render(<Overview character={active} />)
  const row = statRow(sheet, 'Max HP')
  expect(row.querySelector('strong').textContent).toBe('3')
  click(row)
  const details = document.getElementById(row.getAttribute('aria-controls'))
  expect(details.textContent).toContain('Condition-adjusted Constitution−6Minimum of 3 HP after adjustments+4')
  expect(endDose(active, penalty)).toMatchObject({ hp: 2, conditions: [] })
  render(<Overview character={{ ...original, play: [['Max HP', 1]] }} />)
  expect(statRow(sheet, 'Max HP').querySelector('strong').textContent).toBe('3')
})

test('Overview and chem saves share a breakdown while radiation uses its own scope', () => {
  const character = { ...sampleCharacter, temporary: { CON: 14 }, conditions: [
    { id: 'one', name: 'Exposure', effects: [{ op: 'add', target: 'save.fortitude', value: -2 }] },
    { id: 'two', name: 'Exposure', effects: [
      { op: 'add', target: 'save.fortitude', value: -2, scope: { against: 'radiation' } },
    ] },
    { id: 'all', name: 'Morale', effects: [{ op: 'add', target: 'save.all', value: 1 }] },
  ] }
  const roll = vi.fn(() => 10)
  const sheet = render(<Overview character={character} onRoll={roll} />)
  click(sheet.querySelector('[aria-label="Roll Fortitude"]'))
  click(sheet.querySelector('[aria-label="Roll Fortitude versus radiation"]'))
  addictionEvent(character, { name: 'Daily' }, 'daily', false, roll)
  const [normal, radiation, daily] = roll.mock.calls.map(([request]) => request)
  expect(normal.modifier).toBe(4)
  expect(daily).toMatchObject({ modifier: normal.modifier, rows: normal.rows })
  expect(radiation.modifier).toBe(2)
  expect(radiation.rows.filter(([source]) => source === 'Exposure')).toHaveLength(2)
})

test('an unknown save leaves the dose and recovery pending instead of rolling at zero', () => {
  const roll = vi.fn()
  const dose = { id: 'pending', name: 'Pending treatment', save: 'healing', healed: 8 }
  const character = { ...sampleCharacter, saves: [['Fortitude', 'Not recorded']], conditions: [dose] }
  const sheet = render(<Overview character={character} onRoll={roll} />)
  expect(sheet.querySelector('[aria-label="Roll Fortitude"]').disabled).toBe(true)
  expect(endDose(character, dose, roll).error).toContain('Fortitude')
  expect(addictionEvent(character, dose, 'daily', false, roll).error).toContain('Fortitude')
  expect(addictionEvent(character, dose, 'resist', false, roll).error).toContain('Will')
  expect(roll).not.toHaveBeenCalled()
  expect(character.conditions).toEqual([dose])
})

test('places quick rolls between play stats and ability controls and carries the search to Skills', () => {
  const onNavigate = vi.fn()
  const onPreviewSearch = vi.fn()
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { STR: 16 } }}
    onNavigate={onNavigate} onPreviewSearch={onPreviewSearch} />)
  const mainPanel = sheet.querySelector('section')
  expect(mainPanel.nextElementSibling.tagName).toBe('ASIDE')
  expect(mainPanel.querySelector('#edit-hp').value).toBe('18')
  expect([...mainPanel.querySelectorAll('.overview-hp .overview-row-summary strong')].map(node => node.textContent))
    .toEqual(['18', '24'])
  const rest = mainPanel.querySelector('.overview-rest')
  expect(rest.open).toBe(false)
  expect(statRow(sheet, 'Action Points').compareDocumentPosition(rest) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  click(rest.querySelector('summary'))
  expect(rest.querySelector('.rest-preview')).toBeTruthy()
  expect(rest.querySelector('.field-treatment')).toBeTruthy()
  expect(sheet.querySelector('.overview-check-tools').open).toBe(false)
  expect(sheet.querySelectorAll('[id^="edit-temporary-"]')).toHaveLength(6)
  const strength = statRow(sheet, 'Strength (STR)')
  expect(strength.querySelector('strong').textContent).toBe('16 (+3)')
  click(strength)
  expect(strength.parentElement.textContent).toContain('Base score14')
  expect(strength.parentElement.textContent).toContain('Temporary score16')
  expect(mainPanel.querySelector('#edit-actionPoints').value).toBe('4')
  const previews = sheet.querySelector('aside')
  expect(previews.querySelector('h2').textContent).toBe('Quick Rolls')
  expect(previews.nextElementSibling.querySelector('h3').textContent).toBe('Abilities')
  changeValue(previews.querySelector('#preview-query'), '  Search ')
  click(previews.querySelector('[type="submit"]'))
  expect(onPreviewSearch).toHaveBeenCalledWith('  Search ')
})

test('includes temporary scores in ability and saving throw rolls', () => {
  const onRoll = vi.fn()
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { STR: 16, CON: 8 } }} onRoll={onRoll} />)
  expect(sheet.querySelectorAll('.overview-row .roll-button')).toHaveLength(11)
  click(sheet.querySelector('[aria-label="Roll Strength"]'))
  click(sheet.querySelector('[aria-label="Roll Fortitude"]'))
  expect(onRoll).toHaveBeenNthCalledWith(1, expect.objectContaining({
    dice: '1d20', modifier: 3, rows: [['Strength modifier', 2], ['Temporary Strength score', 1]],
  }))
  expect(onRoll).toHaveBeenNthCalledWith(2, expect.objectContaining({
    dice: '1d20', modifier: 2, rows: [['Base save', 3], ['Constitution', 1], ['Temporary Constitution score', -2]],
  }))
})

test('rolls Initiative with the displayed modifier and records its breakdown', () => {
  const onRoll = vi.fn()
  const character = { ...sampleCharacter, temporary: { DEX: 18 }, conditions: [{
    name: 'On alert', effects: [{ op: 'add', target: 'initiative.check', value: 1 }],
  }] }
  const sheet = render(<Overview character={character} onRoll={onRoll} />)
  expect(statRow(sheet, 'Initiative').querySelector('strong').textContent).toBe('+5')
  click(sheet.querySelector('[aria-label="Roll Initiative"]'))
  expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({
    label: 'Initiative', dice: '1d20', modifier: 5,
    rows: expect.arrayContaining([
      ['Dexterity', '+2'], ['Temporary Dexterity score', '+2', 'initiative-0'], ['On alert', '+1', 'initiative-1'],
    ]),
  }))
})

test('expands Initiative even for a saved sheet with only a recorded total', () => {
  const character = { ...sampleCharacter, play: [['Initiative', '+7']],
    feats: [{ name: 'Improved Initiative' }] }
  const sheet = render(<Overview character={character} />)
  const initiative = statRow(sheet, 'Initiative')
  expect(initiative.getAttribute('aria-expanded')).toBe('false')
  click(initiative)
  const detail = document.getElementById(initiative.getAttribute('aria-controls'))
  expect(detail.hidden).toBe(false)
  expect(detail.textContent).toContain('Dexterity+2')
  expect(detail.textContent).toContain('Improved Initiative+4')
  expect(detail.textContent).toContain('Other recorded initiative modifiers+1')
})

test('expands Defense to show recorded equipment, class and the active Dexterity adjustment', () => {
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { DEX: 8 } }} />)
  const defense = statRow(sheet, 'Defense')
  expect(defense.querySelector('strong').textContent).toBe('12')
  click(defense)
  expect(defense.getAttribute('aria-expanded')).toBe('true')
  expect(defense.parentElement.querySelector('.overview-row-detail').hidden).toBe(false)
  expect(defense.parentElement.textContent).toContain('Equipment bonus (Leather jacket)+1')
  expect(defense.parentElement.textContent).toContain('Class bonus (Strong 2)+2')
  expect(defense.parentElement.textContent).toContain('Temporary Dexterity score−3')
})

test('explains a previously saved Defense with no breakdown without counting carried armor', () => {
  const character = {
    ...sampleCharacter,
    classes: [{ name: 'Strong', levels: 1 }],
    species: 'Super Mutant',
    specialAbilities: [{ name: 'Vat Skin' }],
    armor: [],
    inventory: [{ name: 'Leather Armor', quantity: 1 }],
    play: [['Defense', 17]],
  }
  const sheet = render(<Overview character={character} />)
  const defense = statRow(sheet, 'Defense')
  click(defense)
  const rows = [...defense.parentElement.querySelectorAll('.breakdown div')]
  const modifiers = rows.map(row => Number(row.querySelector('dd').textContent.replace('−', '-')))
  expect(modifiers.reduce((sum, modifier) => sum + modifier, 0)).toBe(17)
  expect(defense.parentElement.textContent).toContain('Class bonus (Strong 1)+1')
  expect(defense.parentElement.textContent).toContain('Vat Skin+5')
  expect(defense.parentElement.textContent).toContain('Size (large)−1')
  expect(defense.parentElement.textContent).toContain('Equipment bonus+0')
})

test('replaces the recorded jacket with equipped armor and caps Defense Dexterity after score changes', () => {
  const onRoll = vi.fn()
  const character = { ...sampleCharacter, temporary: { DEX: 18 } }
  const activeArmor = {
    name: 'Power Armor', equipmentBonus: 2, proficient: false, maxDexBonus: 0,
    abilityScorePenalty: -4, attackPenalty: -4, speedFeet: 25,
  }
  const sheet = render(<Overview character={character} activeArmor={activeArmor} equipment={{ activeArmor, weapons: [] }} onRoll={onRoll} />)
  const stat = label => statRow(sheet, label)
  const defense = stat('Defense')
  expect(defense.querySelector('strong').textContent).toBe('14')
  expect(defense.parentElement.textContent).toContain('Equipment bonus (Power Armor, nonproficient)+2')
  expect(defense.parentElement.textContent).toContain('Maximum Dexterity bonus (Power Armor)−2')
  expect(defense.parentElement.textContent).not.toContain('Leather jacket')
  expect(stat('Speed').querySelector('strong').textContent).toBe('25 ft')
  expect(sheet.querySelector('[aria-label="Roll Ranged attack"]').textContent).toBe('Ranged +0')
  click(sheet.querySelector('[aria-label="Roll Reflex"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 3, rows: [
    ['Base save', 1], ['Dexterity', 2], ['Temporary Dexterity score', 2], ['Power Armor (Dexterity score)', -2],
  ] }))
  click(sheet.querySelector('[aria-label="Roll Strength"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 0 }))
  render(<Overview character={character} onRoll={onRoll} activeArmor={{
    ...activeArmor, proficient: true, abilityScorePenalty: 0, strengthScoreBonus: 4,
  }} />)
  click(sheet.querySelector('[aria-label="Roll Strength"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 4 }))
  render(<Overview character={character} activeArmor={null} />)
  expect(stat('Defense').querySelector('strong').textContent).toBe('16')
})

test('shows conditions, applies withdrawal modifiers and disables them under Fixer', () => {
  const onRoll = vi.fn()
  const onDismissCondition = vi.fn()
  const withdrawal = { id: 'med-x', name: 'Med-X withdrawal', kind: 'withdrawal', description: '−1 Dexterity and −2 Fortitude.', effects: [
    { op: 'add', target: 'ability.dexterity.score', value: -1 }, { op: 'add', target: 'save.fortitude', value: -2 },
  ] }
  const character = { ...sampleCharacter, conditions: [withdrawal] }
  const sheet = render(<Overview character={character} onRoll={onRoll} onDismissCondition={onDismissCondition} />)
  click(sheet.querySelector('[aria-label="Roll Fortitude"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 2, rows: expect.arrayContaining([['Med-X withdrawal', -2]]) }))
  click(sheet.querySelector('[aria-label="Roll Reflex"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 2 }))
  click(sheet.querySelector('[aria-label="Dismiss Med-X withdrawal"]'))
  expect(onDismissCondition).toHaveBeenCalledWith('med-x')

  render(<Overview character={{ ...character, conditions: [withdrawal, {
    id: 'fixer', name: 'Fixer', action: 'suppress-withdrawal', kind: 'consumable', durationMinutes: 1440, effects: [],
  }] }} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Fortitude"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 4 }))
  expect(sheet.querySelector('.condition-list').textContent).toContain('Suppressed')
})
