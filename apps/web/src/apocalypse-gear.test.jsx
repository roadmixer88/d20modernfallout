// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { carrying } from '../../../packages/rules/carrying.js'
import { changeValue, click, render } from './test-dom.js'

const cartridge = 'CO₂ cartridge'
const bolts = 'Crossbow bolts'
const disks = 'Disc shooter disks'
const inventory = () => loadCharacter(localStorage).inventory
const count = name => inventory().filter(item => item.name === name).reduce((n, item) => n + item.quantity, 0)
const button = (scope, label) => [...scope.querySelectorAll('button')].find(b => b.textContent === label)

async function session(model, changes = {}) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'shooter', created: true, species: 'Human',
    feats: [{ name: 'Personal Firearms Proficiency' }], attacks: [], inventory: [], armor: [], specialAbilities: [], ...changes })
  const root = render(<CharacterSheet key="start" />)
  const go = async page => act(async () => changeValue(root.querySelector('#section'), page))
  const weapon = () => inventory().find(item => item.apocalypse?.model === model)
  const row = () => root.querySelector('#gear-row-' + weapon().id)
  const roll = (type = 'attack') => root.querySelector('[aria-label="Roll ' + model + ' ' + type + '"]')
  function add(choice, lots = 1) {
    const panel = root.querySelector('details.apocalypse-gear')
    if (!panel.open) click(panel.querySelector('summary'))
    changeValue(panel.querySelector('[name=choice]'), choice)
    if (lots !== 1) changeValue(panel.querySelector('[name=lots]'), String(lots))
    const acquired = panel.querySelector('[name=acquired]')
    if (!acquired.checked) click(acquired)
    click(panel.querySelector('button'))
  }
  function load(payload) {
    const details = row()
    if (!details.open) click(details.querySelector('summary'))
    const panel = details.querySelector('.apocalypse-load')
    changeValue(panel.querySelector('[name=payload]'), payload)
    const confirm = panel.querySelector('[name=confirmed]')
    if (!confirm.checked) click(confirm)
    click(panel.querySelector('button:not(.inline-roll)'))
  }
  await go('gear')
  add(model)
  expect(weapon().loaded).toBe(0)
  click(root.querySelector('[aria-label="Equip ' + model + '"]'))
  return { root, go, add, load, row, weapon, roll }
}

test('Apocalypse gear · Tire shredder needs both resources and grants +2 through confirmation (Apocalypse p. 26)', async () => {
  const { root, go, add, load, weapon, roll, row } = await session('Tire shredder')
  add(bolts, 4)
  load('Bolts')
  expect(count(bolts)).toBe(4)
  expect(weapon().loaded).toBe(0)
  add(cartridge, 2)
  for (const [name, weight] of [[bolts, '.25'], [cartridge, '.5']]) {
    const id = inventory().find(item => item.name === name).id
    const ammo = root.querySelector('#gear-row-' + id)
    click(ammo.querySelector('summary'))
    changeValue(ammo.querySelector('[name=weight]'), weight)
    click(button(ammo, 'Save'))
  }
  expect(carrying(loadCharacter(localStorage))).toMatchObject({ weight: 26, unknown: 0 })
  expect(row().textContent).toContain('Full-round action that provokes')
  load('Bolts')
  expect(count(bolts)).toBe(0)
  expect(count(cartridge)).toBe(1)
  expect(weapon()).toMatchObject({ loaded: 1, apocalypse: { payload: 'Bolts', charges: 1 } })
  render(<CharacterSheet key="reload" />)
  expect(carrying(loadCharacter(localStorage))).toMatchObject({ weight: 26, unknown: 0 })
  expect(roll().textContent).toContain('+6')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(roll())
    expect(weapon().loaded).toBe(0)
    expect(roll()).toBeNull()
    click(button(root, 'Confirm Tire shredder'))
    click(roll('damage'))
    expect(count(cartridge)).toBe(1)
    expect(weapon().apocalypse.charges).toBe(0)
    expect(carrying(loadCharacter(localStorage))).toMatchObject({ weight: 24.5, unknown: 0 })
  } finally { random.mockRestore() }
  await go('gear')
  expect(root.textContent).toContain('24.5 lb')
  add(bolts, 3)
  load('Bolts')
  expect(count(bolts)).toBe(3)
  expect(count(cartridge)).toBe(1)
  expect(weapon().loaded).toBe(0)
})

test('Apocalypse gear · disabled Quick Reload spends a single move across reload, preserving HP', async () => {
  const { add, load, weapon } = await session('Disc shooter', { hp: 0, feats: [{ name: 'Quick Reload' }] })
  add(disks)
  load('Disk')
  render(<CharacterSheet key="disabled" />)
  expect(weapon().loaded).toBe(1)
  expect(loadCharacter(localStorage)).toMatchObject({ hp: 0, abilityUses: { 'round:disabled-action': 1 } })
})

test('Apocalypse gear · Dirty gun remembers irradiated debris and uses two shots per cartridge (Apocalypse p. 26)', async () => {
  const { root, go, add, load, weapon, roll, row } = await session('Dirty gun')
  add(cartridge)
  add('Irradiated debris')
  expect(root.textContent).toContain('moderately radioactive source within 5 ft')
  load('Irradiated debris')
  expect(row().textContent).toContain('moderately radioactive source within 5 ft')
  const rounds = row().querySelector('[name=exposedRounds]')
  changeValue(rounds, '10')
  expect(row().textContent).toContain('Low · Fortitude DC 15')
  changeValue(rounds, '11')
  expect(row().textContent).toContain('Moderate · Fortitude DC 18')
  changeValue(row().querySelector('[name=coverHardness]'), '30')
  expect(row().textContent).toContain('No save needed')
  expect(row().querySelector('[name=loaded]')).toBeNull()
  expect(count('Irradiated debris')).toBe(0)
  expect(weapon()).toMatchObject({ loaded: 1, apocalypse: { charges: 2, payload: 'Irradiated debris' } })
  render(<CharacterSheet key="reload" />)
  expect(carrying(loadCharacter(localStorage)).unknown).toBeGreaterThan(0)
  await go('combat')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(roll())
    expect(root.textContent).toContain('Low radiation')
    expect(weapon().apocalypse.charges).toBe(1)
    await go('gear')
    load('Debris')
    expect(weapon().loaded).toBe(1)
    expect(count(cartridge)).toBe(0)
    await go('combat')
    click(roll())
    expect(weapon().apocalypse.charges).toBe(0)
    await go('gear')
    load('Debris')
    expect(weapon().loaded).toBe(0)
  } finally { random.mockRestore() }
})

test('Apocalypse gear · Disc shooter consumes individual disks or shuriken without gas (Apocalypse p. 26)', async () => {
  const { go, add, load, weapon, roll } = await session('Disc shooter')
  add(disks, 2)
  expect(count(disks)).toBe(20)
  load('Disk')
  expect(count(disks)).toBe(19)
  await go('overview')
  click(roll())
  expect(weapon().loaded).toBe(0)
  await go('gear')
  add('Shuriken')
  load('Shuriken')
  expect(count('Shuriken')).toBe(0)
  expect(count(disks)).toBe(19)
  expect(weapon()).toMatchObject({ loaded: 1, apocalypse: { payload: 'Shuriken' } })
})

test.each([['Rock launcher', 5], ['Heavy rock launcher', 2]])('Apocalypse gear · %s spends a cartridge every %i shots (Apocalypse p. 26)', async (name, shots) => {
  const { go, add, load, weapon, roll } = await session(name)
  add(cartridge)
  for (let n = shots; n > 0; n--) {
    load('Rock')
    expect(weapon()).toMatchObject({ loaded: 1, apocalypse: { charges: n } })
    expect(count(cartridge)).toBe(0)
    await go('combat')
    click(roll())
    expect(weapon()).toMatchObject({ loaded: 0, apocalypse: { charges: n - 1 } })
    await go('gear')
  }
  load('Rock')
  expect(weapon().loaded).toBe(0)
})
