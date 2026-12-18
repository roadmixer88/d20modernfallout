// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { PhysicalDetails } from './pages/physical-details.jsx'
import { CharacterCreation } from './pages/character-creation.jsx'
import { changeValue, render } from './test-dom.js'
import { buildCharacter, creationContext, initialDraft } from './character-creation.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { previewTalents } from '../../../packages/rules/talent-preview.js'

function academic(age, species = 'Human') {
  const draft = { ...initialDraft, species, age: String(age), className: 'Smart', occupation: 'Academic',
    occupationSkills: ['Computer Use', 'Decipher Script', 'Gather Information'], wealthRoll: '5' }
  const context = creationContext(draft)
  return { row: context.occupationOptions.find(o => o.name === 'Academic'), saved: buildCharacter(draft, context) }
}

test('Manual aging guidance keeps scores unchanged at age boundaries (Core p. 36)', () => {
  const root = render(<CharacterCreation />)
  changeValue(root.querySelector('#creation-identity input[type="number"]'), '40')
  expect(root.querySelector('a[href$="#table-1-9-aging-effects"]').parentElement.textContent).toContain('manually')
  for (const species of ['Human','Ghoul']) {
    const base = academic(39, species).saved.abilities
    for (const age of [40,60,80]) expect(academic(age, species).saved.abilities).toEqual(base)
  }
})

test('Academic checks age, overlaps, campaign limits and Wealth (Core p. 33)', () => {
  expect(academic(22).row.status).toBe('blocked')
  const { row, saved } = academic(23)
  expect(row).toMatchObject({ status: 'available', skillCount: 3, wealth: 3 })
  expect(row.skills).not.toContain('Knowledge (arcane lore)')
  expect(saved.occupation).toBe('Academic')
  expect(saved.skillModifiers['core.skill.computer-use']).toEqual([{ source: 'Occupation competence bonus', amount: 1 }])
  expect(saved.skillModifiers['core.skill.gather-information']).toBeUndefined()
})

test.each([
  [0, false, 'blocked'], [2, false, 'blocked'], [3, false, 'available'], [0, true, 'available'],
])('CORE-64 Linguist at multiclass entry with %i paid literacy ranks and paid speech %s', (count, spoke, status) => {
  const draft = { ...initialDraft, age: '25', name: 'June', background: 'Wastelander',
    className: 'Strong', talent: 'Extreme Effort', occupation: 'Academic',
    occupationSkills: ['Research', 'Speak Language', 'Read/Write Language'],
    occupationLanguages: { spoken: 'Spanish', literate: 'French' },
    languageTraining: [
      ...['Spanish', 'German', 'Italian'].slice(0, count).map(name => ({ name, literate: true })),
      ...(spoke ? [{ name: 'French', spoken: true }] : []),
    ] }
  const context = creationContext(draft)
  expect(context.training.spent).toBe(count + Number(spoke))
  saveCharacter(localStorage, buildCharacter(draft, context))
  const sheet = loadCharacter(localStorage)
  expect(sheet.languages).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Spanish', spoken: true, literate: count > 0 }),
    expect.objectContaining({ name: 'French', spoken: spoke, literate: true }),
  ]))
  const state = progressionState(sheet, progressionCatalog(sheet))
  const smart = state.options.find(item => item.hero.name === 'Smart')
  expect(previewTalents(sheet, state, smart).find(t => t.name === 'Linguist').status).toBe(status)
})

test('Physical details · cumulative Human bands and species-specific guidance (Core p. 36)', () => {
  const root = render(<CharacterCreation />)
  const panel = root.querySelector('.physical-details')
  for (const [age, expected] of [
    [11, 'Child · STR -3, DEX -1, CON -3, INT -1, WIS -1, CHA -1'],
    [12, 'Young adult · Original scores'], [16, 'Adult · Original scores'], [39, 'Adult · Original scores'],
    [40, 'Middle age · STR -1, DEX -1, CON -1, INT +1, WIS +1, CHA +1'],
    [60, 'Old · STR -2, DEX -2, CON -2, INT +2, WIS +2, CHA +2'],
    [80, 'Venerable · STR -3, DEX -3, CON -3, INT +3, WIS +3, CHA +3'],
  ]) {
    changeValue(root.querySelector('#creation-identity input[type="number"]'), String(age))
    expect(panel.textContent).toContain(expected)
  }
  const ghoul = render(<PhysicalDetails species="Ghoul" age="80" />)
  expect(ghoul.textContent).toContain('apparent life stage')
  expect(ghoul.textContent).not.toContain('STR')
  expect(ghoul.querySelector('details')).toBeNull()
})

test('Physical details · Table 1-11 reuses the height roll for weight (Core p. 37)', () => {
  const root = render(<CharacterCreation />)
  const panel = root.querySelector('.physical-details details')
  const [height, weight] = panel.querySelectorAll('input')
  changeValue(height, '12')
  changeValue(weight, '5')
  expect(panel.textContent).toContain('6 ft 0 in · 180 lb')
  changeValue(panel.querySelector('select'), 'Female')
  expect(panel.textContent).toContain('5 ft 7 in · 145 lb')
  for (const raw of ['1', '9', '2.5', '']) {
    changeValue(weight, raw)
    expect(panel.textContent).toContain('Enter whole rolls')
  }
})
