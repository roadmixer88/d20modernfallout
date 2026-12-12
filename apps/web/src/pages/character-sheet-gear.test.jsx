// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './character-sheet.jsx'

const equipmentUrl = '/api/compendium/equipment'
const storageKey = 'd20-modern-fallout-rowan-v1'
const catalog = listCampaignEquipment()
const mediumRifle = catalog.find(item => item.size === 'Medium')
const largeRifle = catalog.find(item => item.id === 'fallout.equipment.bolt-action-hunting-rifle')
const medX = catalog.find(item => item.name === 'Med-X')
const berryMentats = catalog.find(item => item.name === 'Berry Mentats')

afterEach(() => vi.unstubAllGlobals())

function button(scope, label) {
  return [...scope.querySelectorAll('button')].find(node => node.textContent.trim() === label)
}

function disclosure(scope, label) {
  return [...scope.querySelectorAll('details')].find(node => {
    const summary = node.querySelector('summary')
    return (summary.querySelector('span') ?? summary).textContent.trim() === label
  })
}

function field(scope, label) {
  return [...scope.querySelectorAll('label')].find(node => {
    const text = node.cloneNode(true)
    text.querySelectorAll('input, select, textarea').forEach(control => control.remove())
    return text.textContent.trim() === label
  }).control
}

function savedInventory() {
  return JSON.parse(localStorage.getItem(storageKey)).inventory
}

function defenseRow(sheet) {
  return [...sheet.querySelectorAll('.overview-row')].find(row =>
    [...row.querySelectorAll('.overview-row-summary span')].some(label => label.textContent === 'Defense'))
}

function openGear(sheet) {
  click(button(sheet.querySelector('.tabs'), 'Gear'))
}

async function openCatalog(sheet) {
  const picker = disclosure(sheet, 'Equipment catalog')
  await act(async () => click(picker.querySelector('summary')))
  return picker
}

test('adds both rifle profiles and separate dose and ingredient stocks, then reloads them without the API', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: catalog }) })
  vi.stubGlobal('fetch', fetch)
  localStorage.setItem(storageKey, JSON.stringify({ hp: 12, notes: 'Legacy notes' }))
  const sheet = render(<CharacterSheet key="first" />)
  expect(sheet.querySelector('#edit-hp').value).toBe('12')
  openGear(sheet)
  expect(disclosure(sheet, 'Leather jacket')).toBeDefined()
  expect(disclosure(sheet, 'Field rations')).toBeDefined()
  const picker = await openCatalog(sheet)
  expect(fetch).toHaveBeenCalledWith(equipmentUrl, expect.objectContaining({ signal: expect.anything() }))

  for (const item of [mediumRifle, largeRifle, medX, berryMentats, medX]) {
    changeValue(field(picker, 'Catalog item'), item.id)
    if (item.kind === 'firearm') {
      expect(picker.textContent).toMatch(new RegExp(`${item.size}.*`, 'i'))
      expect(picker.textContent).toMatch(/3.{0,10}round/i)
      expect(picker.textContent).toMatch(/internal/i)
    } else {
      expect(picker.textContent).toContain(item.recipe.inputs[0])
      expect(picker.textContent).toContain(item.stockSources[0])
    }
    click(button(picker, 'Add catalog item'))
  }

  const inventory = savedInventory()
  const linked = inventory.filter(row => row.catalogId)
  expect(linked.map(row => row.catalogId)).toEqual([mediumRifle.id, largeRifle.id, medX.id, berryMentats.id])
  expect(linked[2].quantity).toBe(2)
  expect(new Set(inventory.map(row => row.id)).size).toBe(inventory.length)
  expect(linked.every(row => row.id !== row.catalogId)).toBe(true)
  expect(inventory.some(row => row.name === 'berry reagent')).toBe(false)
  expect(linked.slice(0, 2).map(row => row.capacity)).toEqual([3, 3])

  const mediumRow = disclosure(sheet, mediumRifle.name)
  click(mediumRow.querySelector('summary'))
  changeValue(field(mediumRow, 'Loaded rounds'), '2')
  click(button(mediumRow, 'Save'))
  expect(savedInventory().find(row => row.catalogId === mediumRifle.id).loaded).toBe(2)
  const firstDose = disclosure(sheet, medX.name)
  click(firstDose.querySelector('summary'))
  changeValue(field(firstDose, 'Finished doses'), '3')
  click(button(firstDose, 'Save'))
  expect(savedInventory().filter(row => row.catalogId === medX.id).map(row => row.quantity)).toEqual([3])

  const custom = disclosure(sheet, 'Add free-form item')
  const addCustom = (name, quantity, stockType) => {
    if (!custom.open) click(custom.querySelector('summary'))
    changeValue(field(custom, 'Item name'), name)
    changeValue(field(custom, 'Quantity'), String(quantity))
    changeValue(field(custom, 'Stock type'), stockType)
    click(button(custom, 'Add free-form item'))
  }
  addCustom('berry reagent', 4, 'ingredient')
  addCustom('Small Energy Cells', 8, 'SEC')
  addCustom('Microfusion Cells', 2, 'MFC')
  addCustom('7.62mm reserve', 12, 'ammunition')

  fetch.mockRejectedValue(new Error('offline'))
  render(<CharacterSheet key="reloaded" />)
  expect(sheet.querySelector('#edit-hp').value).toBe('12')
  openGear(sheet)
  await openCatalog(sheet)
  for (const name of [mediumRifle.name, `Large ${largeRifle.name}`, medX.name, berryMentats.name, 'berry reagent',
    'Small Energy Cells', 'Microfusion Cells', '7.62mm reserve']) {
    expect(disclosure(sheet, name)).toBeDefined()
  }
  expect(savedInventory().filter(row => row.stockType).map(({ stockType, quantity }) => [stockType, quantity]))
    .toEqual([['ingredient', 4], ['SEC', 8], ['MFC', 2], ['ammunition', 12]])
  expect(field(disclosure(sheet, mediumRifle.name), 'Loaded rounds').value).toBe('2')
  expect(field(disclosure(sheet, medX.name), 'Finished doses').value).toBe('3')

  const reloadedDose = disclosure(sheet, medX.name)
  click(reloadedDose.querySelector('summary'))
  changeValue(field(reloadedDose, 'Finished doses'), '0')
  click(button(reloadedDose, 'Save'))
  expect(savedInventory().filter(row => row.catalogId === medX.id).map(row => row.quantity)).toEqual([0])
  click(button(reloadedDose, 'Remove item'))
  click(button(reloadedDose, 'Keep item'))
  expect(savedInventory().filter(row => row.catalogId === medX.id)).toHaveLength(1)
  click(button(reloadedDose, 'Remove item'))
  click(button(reloadedDose, 'Confirm removal'))
  const remainingDose = savedInventory().filter(row => row.catalogId === medX.id)
  expect(remainingDose).toHaveLength(0)
  expect(savedInventory().find(row => row.catalogId === berryMentats.id).id).toBe(linked.at(-1).id)
})

test('handles loading, an HTTP failure, retry and a catalog search with no results', async () => {
  let completeRequest
  const fetch = vi.fn()
    .mockImplementationOnce(() => new Promise(resolve => { completeRequest = resolve }))
    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: catalog }) })
  vi.stubGlobal('fetch', fetch)
  const sheet = render(<CharacterSheet />)
  openGear(sheet)
  const picker = await openCatalog(sheet)
  expect(picker.textContent).toContain('Loading equipment catalog…')
  await act(async () => completeRequest({ ok: false, status: 503 }))
  expect(picker.textContent).toContain('Equipment catalog unavailable.')
  expect(disclosure(sheet, 'Field rations')).toBeDefined()
  await act(async () => click(button(picker, 'Retry catalog')))
  changeValue(field(picker, 'Search equipment'), 'nonexistent equipment')
  expect(picker.textContent).toContain('No catalog items match your search.')
  changeValue(field(picker, 'Search equipment'), 'Med-X')
  expect([...field(picker, 'Catalog item').options].some(option => option.value === medX.id)).toBe(true)
  expect([...field(picker, 'Catalog item').options].some(option => option.value === berryMentats.id)).toBe(false)
})

test.each([
  { items: [], message: 'No equipment is published.' },
  { items: [{ ...medX, recipe: { inputs: 'medical stock' } }], message: 'Equipment catalog unavailable.' },
])('shows an appropriate status for empty and malformed catalog responses ($message)', async ({ items, message }) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items }) }))
  const sheet = render(<CharacterSheet />)
  openGear(sheet)
  const picker = await openCatalog(sheet)
  expect(picker.textContent).toContain(message)
  expect(disclosure(sheet, 'Add free-form item')).toBeDefined()
})

test('equips armor and weapons, updates Defense and roll actions, and restores the loadout', async () => {
  const armor = catalog.find(item => item.name === 'Combat Armor')
  const sheet = render(<CharacterSheet key="initial" loadCatalog={async () => catalog} />)
  const go = async label => {
    await act(async () => button(sheet.querySelector('.tabs'), label).click())
    if (label === 'Skills') await act(async () => { await import('../views/skills.jsx') })
  }
  const named = label => sheet.querySelector(`[aria-label="${label}"]`)
  const defense = () => defenseRow(sheet).querySelector('strong').textContent
  expect(defense()).toBe('15')

  await go('Gear')
  expect([...sheet.querySelectorAll('main h3')].slice(0, 4).map(node => node.textContent))
    .toEqual(['Weapons', 'Armor', 'Consumables', 'Inventory'])
  click(named('Unequip Club'))
  const picker = await openCatalog(sheet)
  changeValue(field(picker, 'Catalog item'), armor.id)
  click(button(picker, 'Add catalog item'))
  expect(named('Equip Combat Armor')).toBeTruthy()
  click(named('Equip Combat Armor'))
  expect(named('Equip Leather jacket')).toBeTruthy()

  await go('Overview')
  expect(defense()).toBe('16')
  expect(defenseRow(sheet).textContent).toContain('Equipment bonus (Combat Armor, nonproficient)+2')
  await go('Skills')
  click(named('Roll Tumble'))
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Combat Armor')

  await go('Combat')
  expect(named('Roll Club attack')).toBeNull()
  expect(disclosure(sheet, 'Combat Armor')).toBeTruthy()
  await go('Gear')
  click(named('Equip Club'))
  await go('Combat')
  expect(named('Roll Club attack')).toBeTruthy()
  expect(named('Roll Club damage')).toBeTruthy()

  render(<CharacterSheet key="reloaded" loadCatalog={async () => []} />)
  expect(defense()).toBe('16')
  await go('Gear')
  click(named('Unequip Combat Armor'))
  const club = disclosure(sheet, 'Club')
  click(club.querySelector('summary'))
  click(button(club, 'Remove item'))
  click(button(club, 'Confirm removal'))
  await go('Overview')
  expect(defense()).toBe('14')
  await go('Combat')
  expect(named('Roll Club attack')).toBeNull()
})

test('uses consumables and tracks, suppresses, treats and dismisses withdrawal conditions', async () => {
  const fixer = catalog.find(item => item.name === 'Fixer')
  const addictol = catalog.find(item => item.name === 'Addictol')
  const inventory = [
    ...[berryMentats, fixer, addictol].map(({ id, name }) => ({ id, name, catalogId: id, stockUnit: 'finished-dose', quantity: 1 })),
    { id: 'first-aid', name: 'Stimpack', quantity: 1 },
  ]
  localStorage.setItem(storageKey, JSON.stringify({ hp: 12, inventory }))
  const sheet = render(<CharacterSheet key="supplied" loadCatalog={async () => []} />)
  const go = async label => act(async () => button(sheet.querySelector('.tabs'), label).click())
  const conditions = () => sheet.querySelector('.conditions')
  const defense = () => defenseRow(sheet).querySelector('strong').textContent
  const use = label => click(sheet.querySelector(`[aria-label="Use ${label}"]`))
  const dismiss = label => click(sheet.querySelector(`[aria-label="Dismiss ${label}"]`))
  await go('Gear')
  const percentile = vi.spyOn(Math, 'random').mockReturnValue(0.99)
  try {
    use('Berry Mentats')
  } finally {
    percentile.mockRestore()
  }
  expect(savedInventory().find(item => item.id === berryMentats.id).quantity).toBe(0)
  expect(sheet.querySelector('[aria-label="Use Berry Mentats"]').disabled).toBe(true)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    use('Stimpack')
  } finally {
    random.mockRestore()
  }
  const withdrawal = disclosure(sheet, 'Track withdrawal')
  click(withdrawal.querySelector('summary'))
  changeValue(field(withdrawal, 'Chem'), medX.id)
  click(button(withdrawal, 'Add withdrawal'))

  await go('Overview')
  expect(conditions().textContent).toContain('Berry Mentats')
  expect(conditions().textContent).toContain('Med-X withdrawal')
  expect(sheet.querySelector('#edit-hp').value).toBe('14')
  expect(defense()).toBe('13')
  await go('Gear')
  use('Fixer')
  await go('Overview')
  expect(defense()).toBe('14')
  expect(conditions().textContent).toContain('Suppressed')

  render(<CharacterSheet key="continued" loadCatalog={async () => []} />)
  expect(defense()).toBe('14')
  dismiss('Fixer')
  expect(defense()).toBe('13')
  await go('Gear')
  const treatment = disclosure(sheet, 'Addictol')
  click(treatment.querySelector('summary'))
  const target = field(treatment, 'Addiction or withdrawal to treat')
  changeValue(target, target.options[1].value)
  click(button(treatment, 'Use Addictol'))
  await go('Overview')
  expect(defense()).toBe('14')
  expect(conditions().textContent).toContain('Recovered from Med-X')
  dismiss('Berry Mentats')
  expect(conditions().textContent).not.toContain('Berry Mentats')
  expect(sheet.querySelector('#edit-hp').value).toBe('14')
})
