// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './test-sheet.jsx'
import { sampleCharacter } from '../sample.js'

const equipmentUrl = '/api/compendium/equipment'
const storageKey = 'd20-modern-fallout-rowan-v1'
const catalog = listCampaignEquipment().filter(item => !item.id.startsWith('homebrew.'))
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
  await act(async () => click(button(sheet, 'Add item')))
  return sheet.querySelector('.gear-catalog')
}

test('owned gear precedes tools and Add item preserves search and keyboard focus', async () => {
  const sheet = render(<CharacterSheet loadCatalog={async () => catalog} />)
  await act(async () => openGear(sheet))
  const toggle = button(sheet, 'Add item')
  const panel = document.getElementById(toggle.getAttribute('aria-controls'))
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(panel.hidden).toBe(true)
  const headings = [...sheet.querySelectorAll('.gear-heading')]
  expect(headings.map(row => row.querySelector('h3').textContent))
    .toEqual(['Weapons', 'Armor', 'Consumables', 'Inventory'])
  for (const [index, item] of ['Club', 'Leather jacket', 'Field rations'].entries()) {
    expect(headings[index].nextElementSibling.contains(disclosure(sheet, item))).toBe(true)
  }
  expect(button(disclosure(sheet, 'Club'), 'View in Combat')).toBeTruthy()
  const ration = sheet.querySelector('[aria-label="Use Field rations"]')
  click(ration)
  expect(ration.disabled).toBe(true)
  click(button(sheet, 'Undo'))
  expect(ration.disabled).toBe(false)
  expect(savedInventory().find(item => item.name === 'Field rations').quantity).toBe(1)
  expect(button(sheet, 'Undo')).toBeUndefined()
  expect(document.activeElement).toBe(disclosure(sheet, 'Field rations').querySelector('summary'))
  const secondary = sheet.querySelector('.gear-secondary')
  expect(headings[3].compareDocumentPosition(secondary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(secondary.querySelector('details[open]')).toBeNull()
  const picker = await openCatalog(sheet)
  expect(panel.hidden).toBe(false)
  const search = field(picker, 'Search equipment')
  changeValue(search, 'Med-X')
  search.focus()
  act(() => search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(toggle)
  click(toggle)
  expect(field(panel, 'Search equipment').value).toBe('Med-X')
  expect(toggle.textContent).toBe('Close')
  click(toggle)
  expect(panel.hidden).toBe(true)
  expect(toggle.textContent).toBe('Add item')
  click(toggle)
  const custom = disclosure(panel, 'Add free-form item')
  click(custom.querySelector('summary'))
  changeValue(field(custom, 'Item name'), 'Chalk')
  click(button(panel, 'Close and return to inventory'))
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(toggle)
  click(toggle)
  expect(field(panel, 'Search equipment').value).toBe('Med-X')
  expect(field(panel, 'Item name').value).toBe('Chalk')
})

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
  expect([...sheet.querySelectorAll('.gear-heading h3')].map(node => node.textContent))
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
  expect(document.activeElement.textContent).toBe('Weapons')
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
  expect(button(sheet, 'Undo')).toBeUndefined()
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    use('Stimpack')
  } finally {
    random.mockRestore()
  }
  const withdrawal = disclosure(sheet, 'Record existing withdrawal')
  click(withdrawal.querySelector('summary'))
  changeValue(field(withdrawal, 'Chem'), medX.id)
  click(button(withdrawal, 'Record addiction and withdrawal'))
  expect([...field(withdrawal, 'Chem').options].some(o => o.value === medX.id)).toBe(false)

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

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function (value) {
      this.returnValue = value
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
})

test('custom gear stays equipped offline and edits preserve the inventory identity', async () => {
  const sheet = render(<CharacterSheet key="templates" loadCatalog={async () => catalog} />)
  const go = async label => act(async () => button(sheet.querySelector('.tabs'), label).click())
  const named = label => sheet.querySelector('[aria-label="' + label + '"]')
  await go('Gear')
  const add = (kind, template, name) => {
    const toggle = sheet.querySelector('.gear-add-toggle')
    if (toggle.getAttribute('aria-expanded') === 'false') click(toggle)
    click(button(sheet, 'Add custom ' + kind))
    const dialog = sheet.querySelector('dialog')
    changeValue(field(dialog, 'Catalog template'), template.id)
    changeValue(field(dialog, 'Item name'), name)
    click(button(dialog, 'Add ' + kind))
    click(named('Equip ' + name))
  }
  add('weapon', catalog.find(row => row.name === 'Club'), 'Moonstone')
  add('armor', catalog.find(row => row.name === 'Combat Armor'), 'Dune suit')
  const original = savedInventory().find(row => row.name === 'Moonstone')
  expect(original.customEquipment).toMatchObject({ progressLevel: '0–4', rangeIncrementFeet: 10 })
  expect(original.catalogId).toBeUndefined()
  const row = disclosure(sheet, 'Moonstone')
  click(row.querySelector('summary'))
  click(button(row, 'Edit custom item'))
  const dialog = sheet.querySelector('dialog')
  changeValue(field(dialog, 'Item name'), 'Blue moon')
  changeValue(field(dialog, 'Weight per item (lb)'), '0.25')
  click(button(dialog, 'Save changes'))
  expect(savedInventory().find(item => item.id === original.id)).toMatchObject({ name: 'Blue moon', weight: '0.25 lb' })
  render(<CharacterSheet key="offline" loadCatalog={async () => []} />)
  expect(defenseRow(sheet).textContent).toContain('Dune suit')
  await go('Combat')
  expect(named('Roll Blue moon damage')).toBeTruthy()
  expect(disclosure(sheet, 'Dune suit')).toBeTruthy()
  await go('Gear')
  expect(named('Unequip Blue moon')).toBeTruthy()
  expect(button(disclosure(sheet, 'Blue moon'), 'Export JSON')).toBeTruthy()
})

test('missing catalog weights can be set locally, cleared and restored with their stack totals', async () => {
  localStorage.setItem(storageKey, JSON.stringify({ inventory: [
    { id: 'doses', catalogId: medX.id, name: medX.name, quantity: 3, stockUnit: 'finished-dose' },
    { id: 'unused', name: 'Empty', quantity: 0 },
  ] }))
  const sheet = render(<CharacterSheet key="initial" loadCatalog={async () => catalog} />)
  await act(async () => openGear(sheet))
  const total = () => sheet.querySelector('.gear-weight').textContent
  const doses = disclosure(sheet, medX.name)
  click(doses.querySelector('summary'))
  const setWeight = value => {
    changeValue(field(doses, 'Weight per dose (lb)'), value)
    click(button(doses, 'Save'))
  }
  expect(total()).toContain('1 entry is missing weight')
  setWeight('0')
  expect(total()).toContain('0 lb')
  expect(total()).not.toContain('missing')
  setWeight('')
  expect(total()).toContain('missing')
  setWeight('0.25')
  expect(doses.querySelector('summary').textContent).toContain('0.25 lb each · 0.75 lb total')
  render(<CharacterSheet key="offline" loadCatalog={async () => []} />)
  await act(async () => openGear(sheet))
  expect(total()).toContain('0.75 lb')
  expect(field(disclosure(sheet, medX.name), 'Weight per dose (lb)').value).toBe('0.25')
})

// The catalog can arrive after Gear opens or while a different character is active.
const revisedWeapon = {
  id: 'homebrew.weapon.glow', name: 'Sunbeam', stockUnit: 'weapon', kind: 'firearm', damage: '1d6',
  magazineCapacity: 4, ammunition: 'Blue cell', weightLb: 0.5,
}
const revisedArmor = {
  id: 'homebrew.armor.cloud', name: 'Cloud shell', stockUnit: 'armor', kind: 'armor', category: 'light',
  equipmentBonus: 3, nonproficientBonus: 1, dr: 2, armorPenalty: 0, weightLb: 0,
}
const oldWeapon = { id: 'w1', catalogId: revisedWeapon.id, stockUnit: 'weapon', name: 'Glow', weight: '2 lb',
  quantity: 1, loaded: 5, capacity: 6, ammunition: 'Old cell' }
const oldArmor = { id: 'a1', catalogId: revisedArmor.id, stockUnit: 'armor', name: 'Cloud', weight: '3 lb',
  localWeight: true, quantity: 3 }
const selected = { weaponIds: ['w1'], armorId: 'a1' }

test('a late catalog refresh updates linked gear, clamps the loaded count and preserves selections and offline rows', async () => {
  const unlinked = { id: 'other', name: 'Cloud shell', weight: '1 lb', quantity: 2 }
  const missing = { ...oldWeapon, id: 'missing', catalogId: 'homebrew.weapon.missing', loaded: 1 }
  localStorage.setItem(storageKey, JSON.stringify({ inventory: [oldWeapon, oldArmor, unlinked, missing], equipped: selected }))
  let finish
  const sheet = render(<CharacterSheet key="initial" loadCatalog={() => new Promise(resolve => { finish = resolve })} />)
  openGear(sheet)
  expect(savedInventory()[0]).toEqual(oldWeapon)
  await act(async () => finish([revisedWeapon, revisedArmor]))
  const stored = JSON.parse(localStorage.getItem(storageKey))
  expect(stored.equipped).toEqual(selected)
  expect(stored.inventory).toEqual([
    { ...oldWeapon, name: 'Sunbeam', weight: '0.5 lb', capacity: 4, ammunition: 'Blue cell', loaded: 4 },
    { id: 'a1', name: 'Cloud shell', quantity: 3, weight: '0 lb', catalogId: revisedArmor.id, stockUnit: 'armor' },
    unlinked, missing,
  ])
  expect(sheet.textContent).toContain('Loaded count reduced from 5 to 4')
  expect(sheet.querySelector('.gear-weight strong').textContent).toBe('4.5 lb')
  expect(sheet.querySelector('[aria-label="Unequip Sunbeam"]')).toBeTruthy()
  expect(sheet.querySelector('[aria-label="Unequip Cloud shell"]')).toBeTruthy()
  const row = disclosure(sheet, 'Sunbeam')
  expect(row.textContent).toContain('4/4 Blue cell')
  expect(field(row, 'Loaded rounds').max).toBe('4')
  click(button(sheet.querySelector('.tabs'), 'Combat'))
  expect(disclosure(sheet, 'Sunbeam')).toBeTruthy()
  expect(disclosure(sheet, 'Cloud shell')).toBeTruthy()
  await act(async () => render(<CharacterSheet key="offline" loadCatalog={async () => { throw Error('offline') }} />))
  openGear(sheet)
  expect(disclosure(sheet, 'Sunbeam').textContent).toContain('4/4 Blue cell')
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual(stored)
})

test('refreshes inactive roster members and keeps new capacity on stacked and depleted rows across reloads', async () => {
  const key = 'd20-modern-fallout-created-v1'
  const base = { ...sampleCharacter, created: true, species: 'Human', inventory: [] }
  const stack = { id: 'w1', catalogId: revisedWeapon.id, name: 'Glow', stockUnit: 'weapon', quantity: 3 }
  const depleted = { ...stack, id: 'empty', quantity: 0 }
  const records = [
    { ...base, id: 'first', name: 'First' },
    { ...base, id: 'second', name: 'Second', inventory: [stack, depleted, oldArmor], equipped: selected },
  ]
  localStorage.setItem(key, JSON.stringify({ activeId: 'first', characters: records }))
  const load = async () => [revisedWeapon, revisedArmor]
  const sheet = render(<CharacterSheet key="roster" loadCatalog={load} />)
  await act(async () => {})
  const stored = JSON.parse(localStorage.getItem(key))
  expect(stored.activeId).toBe('first')
  expect(stored.characters[0]).toEqual(JSON.parse(JSON.stringify(records[0])))
  expect(stored.characters[1].carriedWeight[1]).toBe('1.5 lb')
  expect(stored.characters[1].inventory[0]).toMatchObject({ id: 'w1', name: 'Sunbeam', quantity: 3, capacity: 4, loaded: 0 })
  expect(stored.characters[1].inventory[1]).toMatchObject({ id: 'empty', name: 'Sunbeam', quantity: 0, capacity: 4 })
  changeValue(field(sheet, 'Active character'), 'second')
  openGear(sheet)
  expect(sheet.querySelector('[aria-label="Unequip Sunbeam"]')).toBeTruthy()
  expect(sheet.querySelector('[aria-label="Unequip Cloud shell"]')).toBeTruthy()
  await act(async () => render(<CharacterSheet key="again" loadCatalog={load} />))
  openGear(sheet)
  expect(sheet.querySelectorAll('[aria-label="Equip Sunbeam"], [aria-label="Unequip Sunbeam"]')).toHaveLength(2)
  expect(sheet.querySelector('[aria-label="Unequip Sunbeam"]')).toBeTruthy()
  expect(JSON.parse(localStorage.getItem(key)).characters[1].equipped).toEqual(selected)
})

test('removed fields clear stale values, preserve local estimates and leave personal custom copies alone', async () => {
  const local = { ...oldArmor, id: 'local', quantity: 1 }
  const copy = { id: 'custom', name: 'Glow', quantity: 1, weight: '7 lb', stockUnit: 'weapon',
    customEquipment: { name: 'Glow', kind: 'melee', stockUnit: 'weapon', damage: '1d6', weightLb: 7, attackType: 'Melee' } }
  localStorage.setItem(storageKey, JSON.stringify({ inventory: [oldWeapon, local, copy], equipped: selected }))
  const load = async () => [
    { ...revisedWeapon, magazineCapacity: undefined, ammunition: undefined, weightLb: undefined },
    { ...revisedArmor, weightLb: undefined },
  ]
  const sheet = render(<CharacterSheet loadCatalog={load} />)
  await act(async () => {})
  openGear(sheet)
  expect(savedInventory()).toEqual([
    { id: 'w1', name: 'Sunbeam', catalogId: revisedWeapon.id, stockUnit: 'weapon', quantity: 1 },
    { ...local, name: 'Cloud shell' }, copy,
  ])
  expect(sheet.querySelector('.gear-weight strong').textContent).toBe('10 lb known')
  expect(field(disclosure(sheet, 'Sunbeam'), 'Quantity').value).toBe('1')
  expect(field(disclosure(sheet, 'Cloud shell'), 'Weight per item (lb)').value).toBe('3')
})

test('links only the chosen equipped custom stack and follows later GM revisions by ID', async () => {
  const local = {
    name: 'Cloud Shell', stockUnit: 'armor', kind: 'armor', category: 'light', weightLb: 2,
    equipmentBonus: 1, nonproficientBonus: 0, armorPenalty: 0, dr: 0, description: 'Player notes',
  }
  const inventory = [
    { id: 'a1', quantity: 3, customEquipment: local },
    { id: 'copy', quantity: 1, customEquipment: local },
    oldWeapon,
  ]
  const initial = JSON.stringify({ inventory, equipped: selected })
  localStorage.setItem(storageKey, initial)
  const load = async () => [...catalog, revisedArmor]
  const sheet = render(<CharacterSheet key="personal" loadCatalog={load} />)
  await act(async () => openGear(sheet))
  const row = disclosure(sheet, 'Cloud Shell')
  click(row.querySelector('summary'))
  click(button(row, 'Link to catalog'))
  const dialog = sheet.querySelector('dialog')
  expect(field(dialog, 'Published armor').value).toBe(revisedArmor.id)
  expect(dialog.textContent).toContain('Suggested by name')
  expect(dialog.querySelector('table').textContent).toContain('Player notes')
  expect(localStorage.getItem(storageKey)).toBe(initial)
  click(button(dialog, 'Cancel'))
  expect(localStorage.getItem(storageKey)).toBe(initial)
  click(button(row, 'Link to catalog'))
  click(button(sheet.querySelector('dialog'), 'Confirm link'))
  const stored = JSON.parse(localStorage.getItem(storageKey))
  expect(stored.equipped).toEqual(selected)
  expect(stored.inventory).toHaveLength(3)
  expect(stored.inventory[0]).toEqual({ id: 'a1', quantity: 3, name: 'Cloud shell', weight: '0 lb',
    stockUnit: 'armor', catalogId: revisedArmor.id })
  expect(stored.inventory[1].customEquipment.name).toBe('Cloud Shell')
  expect(sheet.querySelector('[aria-label="Unequip Cloud shell"]')).toBeTruthy()
  expect(disclosure(sheet, 'Cloud shell').querySelector('summary').textContent).toContain('Catalog linked')
  expect(button(disclosure(sheet, 'Cloud shell'), 'Link to catalog')).toBeUndefined()
  expect(button(disclosure(sheet, 'Cloud Shell'), 'Link to catalog')).toBeTruthy()
  const changed = { ...revisedArmor, name: 'Rain shell', weightLb: 1.25, dr: 5 }
  await act(async () => render(<CharacterSheet key="revised" loadCatalog={async () => [changed]} />))
  openGear(sheet)
  expect(sheet.querySelector('[aria-label="Unequip Rain shell"]')).toBeTruthy()
  expect(savedInventory()[0]).toMatchObject({ id: 'a1', quantity: 3, name: 'Rain shell', weight: '1.25 lb' })
  expect(savedInventory()[1]).toEqual(stored.inventory[1])
  expect(sheet.querySelector('.gear-weight strong').textContent).toBe('7.75 lb')
  click(button(sheet.querySelector('.tabs'), 'Combat'))
  expect(disclosure(sheet, 'Rain shell').textContent).toContain('Damage reduction5')
})

test('retries a missing catalog and explicitly links a renamed weapon with a capacity warning', async () => {
  const local = { name: 'Twilight', stockUnit: 'weapon', kind: 'firearm', damage: '1d4', weightLb: 3,
    magazineCapacity: 6, ammunition: 'Old cell' }
  const inventory = [{ id: 'w1', customEquipment: local, quantity: 1, loaded: 5 }]
  const equipped = { weaponIds: ['w1'], armorId: null }
  localStorage.setItem(storageKey, JSON.stringify({ inventory, equipped }))
  const published = { ...revisedWeapon, weightLb: undefined }
  const load = vi.fn().mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce([...catalog, revisedArmor]).mockResolvedValue([revisedArmor, published])
  const sheet = render(<CharacterSheet loadCatalog={load} />)
  await act(async () => openGear(sheet))
  const row = disclosure(sheet, 'Twilight')
  click(row.querySelector('summary'))
  click(button(row, 'Link to catalog'))
  const dialog = sheet.querySelector('dialog')
  const confirm = button(dialog, 'Confirm link')
  expect(confirm.disabled).toBe(true)
  await act(async () => click(button(dialog, 'Retry catalog')))
  expect(dialog.textContent).toContain('No compatible')
  expect(confirm.disabled).toBe(true)
  await act(async () => click(button(dialog, 'Refresh catalog')))
  const picker = field(dialog, 'Published weapon')
  expect([...picker.options].map(option => option.value)).toEqual(['', revisedWeapon.id])
  expect(confirm.disabled).toBe(true)
  changeValue(picker, revisedWeapon.id)
  expect(dialog.textContent).toContain('from 5 to 4')
  expect(dialog.textContent).toContain('local weight of 3 lb')
  click(confirm)
  expect(savedInventory()).toEqual([{ id: 'w1', name: 'Sunbeam', catalogId: revisedWeapon.id, stockUnit: 'weapon',
    quantity: 1, weight: '3 lb', localWeight: true, loaded: 4, capacity: 4, ammunition: 'Blue cell' }])
  expect(JSON.parse(localStorage.getItem(storageKey)).equipped).toEqual(equipped)
  expect(sheet.querySelector('[aria-label="Unequip Sunbeam"]')).toBeTruthy()
  expect(field(disclosure(sheet, 'Sunbeam'), 'Loaded rounds').value).toBe('4')
})
