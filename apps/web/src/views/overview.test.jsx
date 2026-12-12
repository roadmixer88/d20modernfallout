// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Overview } from './overview.jsx'

test('puts play stats before previews, shows temporary score controls and links to full sections', () => {
  const onNavigate = vi.fn()
  const onPreviewSearch = vi.fn()
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { STR: 16 } }}
    onNavigate={onNavigate} onPreviewSearch={onPreviewSearch} />)
  const mainPanel = sheet.querySelector('section')
  expect(mainPanel.nextElementSibling.tagName).toBe('ASIDE')
  expect(mainPanel.querySelector('#edit-hp').value).toBe('18')
  expect(mainPanel.querySelectorAll('[id^="edit-temporary-"]')).toHaveLength(6)
  expect(mainPanel.querySelector('.abilities strong').textContent).toBe('14 (+2) · Temp 16')
  expect(mainPanel.querySelector('#edit-actionPoints').value).toBe('4')
  const previews = sheet.querySelector('aside')
  const links = [...previews.querySelectorAll('.text-button')]
  expect(links.map(button => button.textContent)).toEqual(['View all skills', 'View attacks', 'View armor', 'View inventory'])
  click(links[2])
  expect(onNavigate).toHaveBeenCalledWith('combat', 'armor')
  changeValue(previews.querySelector('input'), '  Search ')
  click(previews.querySelector('[type="submit"]'))
  expect(onPreviewSearch).toHaveBeenCalledWith('  Search ')
})

test('includes temporary scores in ability and saving throw rolls', () => {
  const onRoll = vi.fn()
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { STR: 16, CON: 8 } }} onRoll={onRoll} />)
  expect(sheet.querySelectorAll('.roll-button')).toHaveLength(9)
  click(sheet.querySelector('[aria-label="Roll Strength"]'))
  click(sheet.querySelector('[aria-label="Roll Fortitude"]'))
  expect(onRoll).toHaveBeenNthCalledWith(1, expect.objectContaining({
    dice: '1d20', modifier: 3, rows: [['Strength modifier', 2], ['Temporary Strength score', 1]],
  }))
  expect(onRoll).toHaveBeenNthCalledWith(2, expect.objectContaining({
    dice: '1d20', modifier: 2, rows: [['Base save', 3], ['Constitution', 1], ['Temporary Constitution score', -2]],
  }))
})

test('expands Defense to show recorded equipment, class and the active Dexterity adjustment', () => {
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { DEX: 8 } }} />)
  const defense = [...sheet.querySelectorAll('summary')].find(node => node.querySelector('span').textContent === 'Defense')
  expect(defense.querySelector('strong').textContent).toBe('12')
  click(defense)
  expect(defense.parentElement.open).toBe(true)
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
  const defense = sheet.querySelector('.stats summary')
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
  const sheet = render(<Overview character={character} activeArmor={activeArmor} onRoll={onRoll} />)
  const stat = label => [...sheet.querySelectorAll('summary')].find(node => node.querySelector('span').textContent === label)
  const defense = stat('Defense')
  expect(defense.querySelector('strong').textContent).toBe('14')
  expect(defense.parentElement.textContent).toContain('Equipment bonus (Power Armor, nonproficient)+2')
  expect(defense.parentElement.textContent).toContain('Maximum Dexterity bonus (Power Armor)−2')
  expect(defense.parentElement.textContent).not.toContain('Leather jacket')
  expect(stat('Speed').querySelector('strong').textContent).toBe('25 ft')
  expect(stat('Ranged').querySelector('strong').textContent).toBe('+0')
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
