// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { hazardProfiles } from '../../../packages/compendium/hazard-profiles.js'
import { hazardSave } from '../../../packages/rules/hazard-followup.js'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'

function open() {
  const sheet = render(<CharacterSheet />)
  click([...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === 'Campaign & notes'))
  const panel = sheet.querySelector('.hazard-followup')
  click(panel.querySelector('summary'))
  const field = label => [...panel.querySelectorAll('label')].find(l =>
    l.textContent.trim().startsWith(label))?.querySelector('select,input')
  const set = (label, value) => changeValue(field(label), value)
  const roll = () => click(panel.querySelector('button.roll-button'))
  const result = () => panel.querySelector('[role=status]')?.textContent
  return { sheet, panel, field, set, roll, result }
}

test('Hazard follow-up · radiation treatment adds ranks for one save and keeps advanced access manual', () => {
  const { sheet, panel, field, set, roll } = open()
  expect(panel.textContent).toContain('PL 6 Neutrad')
  expect(panel.textContent).toContain('1d4 hours')
  expect(panel.textContent).toContain('10 minutes')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
  try {
    roll()
    const total = () => Number(sheet.querySelector('.roll-result strong').textContent)
    const before = total()
    click(field('Treat Injury'))
    set('Caregiver ranks', '-1')
    expect(panel.querySelector('button.roll-button')).toBeNull()
    set('Caregiver ranks', '3')
    roll()
    expect(total()).toBe(before + 3)
    expect(sheet.querySelector('.roll-entry').textContent).toContain('Treat Injury ranks+3')
    expect(field('Treat Injury').checked).toBe(false)
    roll()
    expect(total()).toBe(before)
  } finally { random.mockRestore() }
})

test('Hazard follow-up · poison immunity, secondary save after success and separate scorpion profiles', () => {
  const { panel, field, set, result } = open()
  set('Hazard profile', 'Lesser rad scorpion')
  expect(panel.textContent).toContain('DC 18')
  expect(panel.textContent).toContain('1d6 Str')
  expect(field('Treat Injury')).toBeUndefined()
  click(field('Immune'))
  expect(panel.querySelector('button.roll-button')).toBeNull()
  expect(result()).toContain('Skip')
  click(field('Immune'))
  set('Confirmed result', 'success')
  expect(result()).toContain('one minute')
  set('Save timing', 'later')
  expect(result()).toBeUndefined()
  expect(panel.textContent).toContain('attack action')
  click(field('Treat Injury'))
  set('Caregiver ranks', '4')
  set('Hazard profile', 'Greater rad scorpion')
  expect(field('Caregiver ranks')).toBeUndefined()
  expect(panel.textContent).toContain('DC 26')
  set('Save timing', 'later')
  set('Confirmed result', 'failure')
  expect(result()).toContain('1d8 Str')
  expect(result()).not.toContain('one minute')
})

test('Hazard follow-up · filth fever incubation, consecutive successes and marked secondary damage', () => {
  const { field, set, result } = open()
  set('Hazard profile', 'Filth fever (rat bite)')
  set('Confirmed result', 'failure')
  expect(result()).toContain('After 1d3 days, apply 1d3 Dex and 1d3 Con')
  set('Save timing', 'later')
  set('Confirmed result', 'success')
  expect(result()).toContain('Save again tomorrow')
  click(field('Previous'))
  expect(result()).toContain('sickness ends')
  set('Confirmed result', 'failure')
  expect(result()).toContain('Reset the success streak')
  expect(result()).not.toContain('drain')
  set('Hazard profile', 'West Nile virus')
  set('Save timing', 'later')
  expect(field('Previous').checked).toBe(false)
  set('Confirmed result', 'failure')
  expect(result()).toContain('1d2 Dex and 1d2 Con*')
  expect(result()).toContain('permanent drain')
})

test('Hazard follow-up · all seven Core profiles keep their own DC, delay and effects', () => {
  expect(hazardProfiles.slice(4, 11).map(p => [p.name, p.dc, p.incubation, p.initial, p.secondary])).toEqual([
    ['Anthrax', 16, '1d2 days', '1 Con', '1d4 Con*'],
    ['Smallpox (Core)', 15, '2d4 days', '1 Str and 1 Con', '1d2 Str and 1d2 Con'],
    ['Pneumonia', 12, '1d4 days', '1 Str', '1d3 Str and 1d3 Con'],
    ['Hantavirus', 14, '1 day', '1d2 Str', '1d2 Str* and 1d2 Con*'],
    ['Necrotizing fasciitis', 13, '1d6 days', '1 Con', '1d3 Con*'],
    ['West Nile virus', 12, '1d4 days', '1 Dex and 1 Con', '1d2 Dex and 1d2 Con*'],
    ['Salmonellosis', 13, '1 day', '1 Str and 1 Dex', '1 Str and 1d3 Dex'],
  ])
  const initial = hazardSave(sampleCharacter, null, 'disease', false, 3)
  expect(initial).toEqual(hazardSave(sampleCharacter, null, 'disease', true, 0))
  expect(hazardSave(sampleCharacter, null, 'disease', true, 3).modifier).toBe(initial.modifier + 3)
})

test('Hazard follow-up · a failure breaks a prior success even before the next roll', () => {
  const { field, set, result, roll } = open()
  click(field('Previous'))
  set('Confirmed result', 'failure')
  expect(field('Previous').checked).toBe(false)
  roll()
  set('Confirmed result', 'success')
  expect(result()).toContain('One daily success')
  click(field('Treat Injury'))
  set('Caregiver ranks', '3')
  roll()
  set('Confirmed result', 'success')
  expect(result()).toContain('sickness ends')
})

test('Hazard follow-up · inhaled disease combines scoped saves once and only at exposure', () => {
  const hero = { ...sampleCharacter, feats: [{ name: 'Ultra Immune System' }],
    conditions: [{ name: 'Care', effects: [{ op: 'add', target: 'save.disease', value: 3 }] }] }
  const helmet = { matchingHelmet: true }
  const initial = hazardSave(hero, helmet, 'disease', false, 0, true)
  expect(initial.modifier).toBe(14)
  expect(initial.targets).toContain('save.airborne')
  expect(initial.targets).toContain('save.disease')
  expect(hazardSave(hero, helmet, 'disease', true, 0, true).modifier).toBe(9)
  expect(hazardSave(hero, helmet, 'disease', false, 0, false).modifier).toBe(9)
  const { field, panel, set } = open()
  set('Hazard profile', 'Pneumonia')
  expect(panel.textContent).toContain('Inhaled exposure')
  set('Save timing', 'later')
  expect(panel.textContent).not.toContain('Inhaled exposure')
  set('Hazard profile', 'Smallpox (Core)')
  click(field('Airborne'))
  expect(panel.textContent).toContain('Inhaled exposure')
})

test.each([{ mutations: ['Ultra Immune System'] }, { feats: [{ name: 'Ultra Immune System' }] }])(
  'Hazard follow-up · convert marked drain once for %j', trait => {
    saveCharacter(localStorage, { ...sampleCharacter, id: 'immune', created: true, ...trait })
    const { set, result } = open()
    set('Hazard profile', 'West Nile virus')
    set('Save timing', 'later')
    set('Confirmed result', 'failure')
    expect(result()).toContain('converts permanent drain to temporary damage')
    expect(result()).toContain('only once')
  })
