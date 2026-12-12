// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { listCampaignRules } from '../../../../packages/compendium/campaign-rules.js'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './character-sheet.jsx'

const equipment = listCampaignEquipment()
const rules = listCampaignRules()
const response = items => ({ ok: true, json: async () => ({ items }) })
const saved = () => JSON.parse(localStorage.getItem('d20-modern-fallout-rowan-v1'))
const button = (scope, text) => [...scope.querySelectorAll('button')].find(node => node.textContent.includes(text))
const results = sheet => [...sheet.querySelectorAll('.catalog-results button')]

afterEach(() => vi.unstubAllGlobals())

async function open(section, fetch) {
  vi.stubGlobal('fetch', fetch)
  const sheet = render(<CharacterSheet />)
  await act(async () => changeValue(sheet.querySelector('#section'), section))
  return sheet
}

test('browses from Gear, adds separate rows and leaves equipment choices unchanged', async () => {
  const sheet = await open('gear', vi.fn().mockResolvedValue(response(equipment)))
  const before = [...sheet.querySelectorAll('[aria-label^="Unequip "]')].map(node => node.ariaLabel)
  click(button(sheet, 'Browse equipment catalog'))
  expect(document.activeElement.textContent).toBe('Equipment catalog')
  const search = sheet.querySelector('input[type="search"]')
  const category = sheet.querySelector('.catalog select')
  changeValue(category, 'Firearm')
  changeValue(search, '7.62MM')
  expect(results(sheet)).toHaveLength(2)
  const rifle = button(sheet, 'Large Bolt-Action')
  click(rifle)
  expect(document.activeElement.textContent).toBe('Large Bolt-Action Hunting Rifle')
  expect(sheet.querySelector('article').textContent).toContain('Fallout d20 Rules.pdf · PDF p. 63')
  expect(sheet.querySelector('article input')).toBeNull()
  click(button(sheet, 'Add to Gear'))
  expect(saved().inventory.at(-1)).toMatchObject({ capacity: 3, loaded: 0, quantity: 1, stockUnit: 'weapon' })
  click(button(sheet, 'Back to results'))
  expect(document.activeElement).toBe(rifle)
  expect(category.value).toBe('Firearm')
  changeValue(category, 'Chem')
  expect(sheet.querySelector('.catalog').textContent).toContain('No matches')
  click(button(sheet, 'Clear filters'))
  expect(document.activeElement).toBe(search)
  expect(sheet.querySelector('.catalog-pages').textContent).toContain(`of ${equipment.length} entries`)
  changeValue(search, 'Berry Mentats')
  click(button(sheet, 'Berry Mentats'))
  expect(sheet.querySelector('article').textContent).toContain('168 hours')
  expect(sheet.querySelector('article label').textContent).toContain('Finished doses')
  changeValue(sheet.querySelector('article input'), '4')
  click(button(sheet, 'Add to Gear'))
  expect(saved().inventory.at(-1)).toMatchObject({ quantity: 4, stockUnit: 'finished-dose' })
  click(button(sheet, 'Back to results'))
  changeValue(search, 'Advanced Power Armor MkII')
  click(button(sheet, 'Advanced Power Armor MkII'))
  expect(sheet.querySelector('article').textContent).toContain('Proficient Strength bonus+6')
  expect(sheet.querySelector('article').textContent).toContain('FALLOUT-35')
  changeValue(sheet.querySelector('article input'), '2')
  click(button(sheet, 'Add to Gear'))
  expect(saved().inventory.at(-1)).toMatchObject({ quantity: 2, stockUnit: 'armor' })
  click(button(sheet, 'View Gear'))
  expect([...sheet.querySelectorAll('[aria-label^="Unequip "]')].map(node => node.ariaLabel)).toEqual(before)
  expect(sheet.querySelector('[aria-label="Equip Advanced Power Armor MkII"]')).toBeTruthy()
})

test('pages through rules, searches rulings, and distinguishes class levels', async () => {
  const fetch = vi.fn().mockResolvedValue(response(rules))
  const sheet = await open('rules', fetch)
  expect(fetch).toHaveBeenCalledWith('/api/compendium/rules', expect.anything())
  expect(results(sheet)).toHaveLength(24)
  click(button(sheet, 'Next'))
  const result = results(sheet)[0]
  click(result)
  expect(sheet.querySelector('article').textContent).toContain('Applicability')
  click(button(sheet, 'Back to results'))
  expect(document.activeElement).toBe(result)
  const search = sheet.querySelector('.catalog input')
  const [type, eligibility] = sheet.querySelectorAll('.catalog select')
  changeValue(search, 'fallout-31')
  changeValue(type, 'Rule')
  changeValue(eligibility, 'NPC only')
  expect(results(sheet)).toHaveLength(0)
  changeValue(eligibility, 'Class feature')
  expect(results(sheet)).toHaveLength(2)
  click(button(sheet, 'Raider Ringleader level 8'))
  expect(sheet.querySelector('article').textContent).toContain('+2 morale bonus')
  click(button(sheet, 'Back to results'))
  click(button(sheet, 'Clear filters'))
  changeValue(search, 'trailblazing')
  changeValue(type, 'Class')
  click(button(sheet, 'Expedition Explorer'))
  const capstone = sheet.querySelector('tbody tr:last-child')
  expect([...capstone.cells].slice(5, 7).map(cell => cell.textContent)).toEqual(['+7', '+5'])
})

test.each(['catalog', 'rules'])('%s distinguishes HTTP errors, invalid records, and empty responses', async section => {
  const fetch = vi.fn().mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce(response([{ id: 'bad' }])).mockResolvedValueOnce(response([]))
  const sheet = await open(section, fetch)
  for (let i = 0; i < 2; i++) {
    expect(sheet.querySelector('.catalog [role="alert"]').textContent).toContain('unavailable')
    await act(async () => click(button(sheet, 'Retry')))
  }
  expect(sheet.querySelector('.catalog [role="status"]').textContent).toContain('published')
  expect(results(sheet)).toHaveLength(0)
})

test('finds resolved rules on the relevant entries without an adjudication filter', async () => {
  const sheet = await open('rules', vi.fn().mockResolvedValue(response(rules)))
  expect(sheet.querySelector('.catalog-controls').textContent).not.toMatch(/Adjudication|Source ruling/i)
  const search = sheet.querySelector('.catalog input')
  for (const [query, title, expected] of [
    ['aura sight', 'Mutations and psionic progression', 'reference only'],
    ['fallout-36', 'Bonsai', '1d4 fruits'],
    ['initiative actions', 'Initiative, actions', 'PDF pp. 129'],
    ['Fast Hero', 'Fast Hero', 'Base skill points'],
    ['Voodoo', 'Wasteland chems', 'Mutie'],
    ['Finesse', 'Finesse', 'lowest half'],
  ]) {
    changeValue(search, query)
    const hit = results(sheet).find(node => node.querySelector('strong').textContent.startsWith(title))
    expect(hit, title).toBeDefined()
    click(hit)
    expect(sheet.querySelector('article').textContent).toContain(expected)
    click(button(sheet, 'Back to results'))
    expect(document.activeElement).toBe(hit)
  }
})

test('separates reference material, pack quantities and active doses', async () => {
  const sheet = await open('catalog', vi.fn().mockResolvedValue(response(equipment)))
  const search = sheet.querySelector('.catalog input')
  const [category, gear] = sheet.querySelectorAll('.catalog select')
  changeValue(gear, 'Reference only')
  changeValue(category, 'Availability')
  expect(results(sheet)).toHaveLength(17)
  click(button(sheet, 'Robots, drones'))
  expect(sheet.querySelector('article').textContent).toContain('Fallout d20 Rules')
  expect(sheet.querySelector('article form')).toBeNull()
  click(button(sheet, 'Back to results'))
  click(button(sheet, 'Clear filters'))
  changeValue(search, '.223 FMJ')
  click(button(sheet, '.223 FMJ'))
  expect(sheet.querySelector('article label').textContent).toContain('Packs')
  changeValue(sheet.querySelector('article input'), '2')
  click(button(sheet, 'Add to Gear'))
  expect(saved().inventory.at(-1)).toMatchObject({ stockUnit: 'item', quantity: 2, weight: '2 lb' })
  click(button(sheet, 'Back to results'))
  changeValue(search, 'Psycho')
  click(results(sheet)[0])
  expect(sheet.querySelector('article').textContent).toContain('Recipe · drugs.pdf · PDF p. 3')
  click(button(sheet, 'Add to Gear'))
  click(button(sheet, 'View Gear'))
  expect(sheet.querySelector('.gear-add').textContent).not.toContain('Autodoc')
  click(sheet.querySelector('[aria-label="Use Psycho"]'))
  expect(saved().inventory.at(-1)).toMatchObject({ quantity: 0, stockUnit: 'finished-dose' })
  expect(saved().conditions).toContainEqual(expect.objectContaining({ name: 'Psycho', durationMinutes: 360 }))
})

test('Voodoo restocks the empty row, refreshes without stacking and expires into a crash', async () => {
  const sheet = await open('catalog', vi.fn().mockResolvedValue(response(equipment)))
  const go = async name => act(async () => button(sheet.querySelector('.tabs'), name).click())
  const stat = label => [...sheet.querySelectorAll('.overview-row-summary')].find(row =>
    row.textContent.includes(label)).querySelector('strong').textContent
  const add = count => {
    changeValue(sheet.querySelector('.catalog input'), 'Voodoo')
    click(results(sheet)[0])
    changeValue(sheet.querySelector('article input'), String(count))
    click(button(sheet, 'Add to Gear'))
    click(button(sheet, 'View Gear'))
  }
  const use = random => {
    const dice = vi.spyOn(Math, 'random').mockReturnValue(random)
    try {
      click(sheet.querySelector('[aria-label="Use Voodoo"]'))
    } finally {
      dice.mockRestore()
    }
  }
  add(1)
  const dose = saved().inventory.at(-1)
  use(0.75)
  expect(saved().inventory.at(-1).quantity).toBe(0)
  expect(saved().conditions).toMatchObject([{ name: 'Voodoo', temporaryHp: 7, durationMinutes: 60 }])
  expect(sheet.querySelector('.roll-list').textContent).toContain('Voodoo temporary HP')
  await go('Overview')
  expect(stat('Dexterity (DEX)')).toBe('16 (+3)')
  expect(stat('Reflex')).toBe('+6')
  expect(stat('Initiative')).toBe('+5')
  expect(stat('Ranged')).toBe('+7')
  expect(stat('Current HP')).toBe('18')
  expect(stat('Temporary HP')).toBe('7')
  const remaining = sheet.querySelector('[id^="edit-temp-hp-"]')
  changeValue(remaining, '4')
  click(button(remaining.form, 'Save'))
  expect(stat('Temporary HP')).toBe('4')
  await go('Equipment catalog')
  add(3)
  expect(sheet.querySelectorAll('[aria-label="Use Voodoo"]')).toHaveLength(1)
  expect(saved().inventory.at(-1)).toMatchObject({ id: dose.id, quantity: 3 })
  use(0.125)
  expect(saved().inventory.at(-1).quantity).toBe(2)
  expect(saved().conditions).toMatchObject([{ name: 'Voodoo', temporaryHp: 2, durationMinutes: 60 }])
  render(<CharacterSheet key="reload-voodoo" />)
  expect(stat('Temporary HP')).toBe('2')
  expect(stat('Dexterity (DEX)')).toBe('16 (+3)')
  expect(stat('Reflex')).toBe('+6')
  click(sheet.querySelector('[aria-label="End dose of Voodoo"]'))
  expect(saved().conditions).toMatchObject([{ kind: 'crash', name: 'Voodoo crash', durationMinutes: 60 }])
  expect(sheet.querySelector('[id^="edit-temp-hp-"]')).toBeNull()
  expect(stat('Current HP')).toBe('18')
  expect(stat('Dexterity (DEX)')).toBe('12 (+1)')
  expect(stat('Initiative')).toBe('−1')
  expect(stat('Reflex')).toBe('+0')
  await go('Gear')
  use(0)
  expect(saved().conditions).toMatchObject([{ name: 'Voodoo', temporaryHp: 1 }])
  await go('Overview')
  expect(stat('Reflex')).toBe('+6')
  expect(sheet.querySelector('.conditions').textContent).not.toContain('Voodoo crash')
  click(button(sheet, 'End dose'))
  click(sheet.querySelector('[aria-label="Dismiss Voodoo crash"]'))
  expect(stat('Dexterity (DEX)')).toBe('14 (+2)')
  expect(stat('Reflex')).toBe('+3')
  expect(saved().conditions).toEqual([])
})
