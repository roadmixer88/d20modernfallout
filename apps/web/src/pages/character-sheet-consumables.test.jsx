// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './test-sheet.jsx'
import { sampleCharacter } from '../sample.js'
import { saveCharacter, loadCharacter } from '../character-storage.js'

const catalog = listCampaignEquipment()
const storageKey = 'd20-modern-fallout-rowan-v1'
const saved = () => JSON.parse(localStorage.getItem(storageKey))
const loadCatalog = async () => catalog
afterEach(() => vi.restoreAllMocks())

async function chemSheet(name, hero) {
  const item = catalog.find(row => row.name === name)
  const inventory = [{ id: item.id, name, catalogId: item.id, stockUnit: item.stockUnit, quantity: 1 }]
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'chem-test', hp: 17, inventory, ...hero })
  const sheet = render(<CharacterSheet loadCatalog={loadCatalog} />)
  await act(async () => changeValue(sheet.querySelector('#section'), 'gear'))
  return sheet
}

test('Gear previews and applies Glowing One healing to Ultra Stimpack', async () => {
  const sheet = await chemSheet('Ultra Stimpack', { species: 'Ghoul', classes: [{ name: 'Glowing One', levels: 7 }] })
  expect(sheet.textContent).toContain('Restore ¾ of missing HP')
  click(sheet.querySelector('[aria-label="Use Ultra Stimpack"]'))
  expect(loadCharacter(localStorage).hp).toBe(22)
})

test('Gear and Overview show Psychotic effects through withdrawal', async () => {
  const sheet = await chemSheet('Psycho', { species: 'Super Mutant', feats: [{ name: 'Psychotic' }] })
  expect(sheet.textContent).toContain('Psychotic · +6 Strength')
  vi.spyOn(Math, 'random').mockReturnValue(.04)
  click(sheet.querySelector('[aria-label="Use Psycho"]'))
  await act(async () => changeValue(sheet.querySelector('#section'), 'overview'))
  expect(sheet.querySelector('.conditions').textContent).toContain('Reduce HP damage by 10')
  click(sheet.querySelector('[aria-label^="Start withdrawal for Psycho"]'))
  expect(sheet.querySelector('.conditions').textContent).toContain('−1 Strength and Dexterity')
})

test('Gear and Overview show the same Flower Child risk and withdrawal as the dose roll', async () => {
  const jet = catalog.find(item => item.name === 'Jet')
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'flower', feats: [{ name: 'Flower Child' }],
    inventory: [{ id: 'jet', name: 'Jet', catalogId: jet.id, stockUnit: jet.stockUnit, quantity: 1 }] })
  const sheet = render(<CharacterSheet loadCatalog={loadCatalog} />)
  const go = section => act(async () => changeValue(sheet.querySelector('#section'), section))
  await go('gear')
  expect(sheet.textContent).toContain('Personal addiction chance · 45%')
  vi.spyOn(Math, 'random').mockReturnValue(.44)
  click(sheet.querySelector('[aria-label="Use Jet"]'))
  expect(sheet.querySelector('.roll-label').textContent).toContain('45%')
  await go('overview')
  click(sheet.querySelector('[aria-label^="Start withdrawal for Jet"]'))
  expect(loadCharacter(localStorage).conditions.find(c => c.kind === 'withdrawal').durationMinutes).toBe(30)
  expect(sheet.querySelector('.conditions').textContent).toContain('30 min')
})

async function session(names = [], hp = 18, quantity = 1) {
  const inventory = names.map(name => {
    const { id, stockUnit } = catalog.find(item => item.name === name)
    return { name, id: 'row-' + id, catalogId: id, stockUnit, quantity }
  })
  localStorage.setItem(storageKey, JSON.stringify({ hp, inventory }))
  const sheet = render(<CharacterSheet loadCatalog={loadCatalog} />)
  async function go(section) {
    await act(async () => changeValue(sheet.querySelector('#section'), section))
    if (section === 'skills') await act(async () => { await import('../views/skills.jsx') })
  }
  function stat(label) {
    return [...sheet.querySelectorAll('.overview-row-summary')].find(row =>
      row.textContent.includes(label)).querySelector('strong').textContent
  }
  const action = label => click(sheet.querySelector(`[aria-label="${label}"]`))
  const use = name => action('Use ' + name)
  const dismiss = name => action('Dismiss ' + name)
  const skill = name => [...sheet.querySelectorAll('summary')].find(node => node.querySelector('span')?.textContent === name)
  const conditions = () => sheet.querySelector('.conditions').textContent
  await go('gear')
  const chip = name => [...sheet.querySelectorAll('.condition-chip')].find(node =>
    node.querySelector('strong').textContent === name)
  const end = name => click(chip(name).querySelector(':scope > button'))
  return { sheet, go, stat, use, dismiss, action, skill, conditions, chip, end }
}

test.each([
  ['ability.strength.score', 'Strength (STR)', '14 (+2)', '16 (+3)'],
  ['ability.dexterity.score', 'Dexterity (DEX)', '14 (+2)', '16 (+3)'],
  ['ability.constitution.score', 'Constitution (CON)', '12 (+1)', '14 (+2)'],
  ['ability.intelligence.score', 'Intelligence (INT)', '14 (+2)', '16 (+3)'],
  ['ability.wisdom.score', 'Wisdom (WIS)', '10 (+0)', '12 (+1)'],
  ['ability.charisma.score', 'Charisma (CHA)', '8 (−1)', '10 (+0)'],
  ['save.fortitude', 'Fortitude', '+4', '+6'],
  ['save.reflex', 'Reflex', '+3', '+5'],
  ['save.will', 'Will', '+1', '+3'],
  ['defense.total', 'Defense', '14', '16'],
])('custom consumable changes %s and dismissal restores the baseline', async (target, label, base, boosted) => {
  const { sheet, go, stat, use, dismiss, conditions } = await session()
  const form = sheet.querySelector('[name="stockType"]').form
  click(form.closest('details').querySelector('summary'))
  const fill = (field, text) => changeValue(form.elements.namedItem(field), text)
  fill('name', 'Test tonic')
  fill('stockType', 'consumable')
  fill('effectTarget', target)
  fill('effectAmount', '2')
  click(form.querySelector('button[type="submit"]'))
  use('Test tonic')
  expect(saved().inventory[0].quantity).toBe(0)
  await go('overview')
  expect(conditions()).toContain('Test tonic')
  expect(stat(label)).toBe(boosted)
  if (target === 'ability.constitution.score') expect(stat('Max HP')).toBe('27')
  if (target === 'ability.strength.score') {
    await go('combat')
    expect(sheet.querySelector('.stats').textContent).toContain('Melee+5')
    await go('overview')
  }
  if (target === 'ability.dexterity.score') expect(stat('Initiative')).toBe('+3')
  dismiss('Test tonic')
  expect(stat(label)).toBe(base)
  expect(saved().conditions).toEqual([])
})

test('Chamelion affects Hide only and Berry Mentats distinguishes ordinary and living-target Spot', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.99)
  const { sheet, go, stat, skill, action, use, dismiss } = await session(['Chamelion', 'Berry Mentats'])
  use('Chamelion')
  use('Berry Mentats')
  expect(saved().conditions.map(({ name, durationMinutes }) => [name, durationMinutes]))
    .toEqual([['Chamelion', 10], ['Berry Mentats', 60]])
  await go('overview')
  expect(stat('Intelligence (INT)')).toBe('16 (+3)')
  changeValue(sheet.querySelector('#preview-query'), 'Search')
  expect(skill('Search').textContent).toContain('+7')
  expect(stat('Dexterity (DEX)')).toBe('14 (+2)')
  await go('skills')
  expect(skill('Hide').textContent).toContain('+6')
  expect(skill('Search').textContent).toContain('+7')
  expect(skill('Spot').textContent).toContain('+0')
  click(skill('Spot'))
  action('Roll Spot (living creature within 30 ft)')
  expect(sheet.querySelector('.roll-list').textContent).toContain('Berry Mentats+2')
  await go('overview')
  dismiss('Berry Mentats')
  dismiss('Chamelion')
  await go('skills')
  expect(skill('Hide').textContent).toContain('+2')
  expect(skill('Search').textContent).toContain('+6')
  expect(sheet.querySelector('[aria-label="Roll Spot (living creature within 30 ft)"]')).toBeNull()
})

test('Gear preserves doses and HP after death (Core pp. 142, 182)', async () => {
  const names = ['Stimpak', 'Ultra Stimpack', 'Healing Powder', 'Super Stimpack', 'Trauma Pack', 'Buffout']
  const { sheet, use } = await session(names, -10)
  const before = saved()
  expect(sheet.textContent).toContain('Ordinary healing cannot restore this character')
  for (const name of names) {
    expect(sheet.querySelector(`[aria-label="Use ${name}"]`).disabled).toBe(true)
    use(name)
  }
  expect(saved()).toEqual(before)
})

test('Stimpak caps healing and adds thirst, while Med-X describes physical damage reduction without changing Defense', async () => {
  const { go, stat, use, conditions, dismiss } = await session(['Stimpak', 'Med-X'], 23)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.99)
  try {
    use('Stimpak')
    use('Med-X')
  } finally {
    random.mockRestore()
  }
  await go('overview')
  expect(stat('Current HP')).toBe('24')
  expect(stat('Defense')).toBe('14')
  expect(conditions()).toMatch(/Thirst.*10 min.*Med-X.*physical weapon damage by 3.*60 min/)
  dismiss('Stimpak')
  dismiss('Med-X')
  expect(stat('Current HP')).toBe('24')
})

test('Fixer suppresses both withdrawals, Addictol removes only the selected one', async () => {
  const { go, stat, sheet, use, dismiss, conditions } = await session(['Fixer', 'Addictol'])
  const form = sheet.querySelector('[name="withdrawal"]').form
  click(form.closest('details').querySelector('summary'))
  for (const name of ['Med-X', 'Berry Mentats']) {
    changeValue(form.elements.withdrawal, catalog.find(item => item.name === name).id)
    click(form.querySelector('[type="submit"]'))
  }
  await go('overview')
  expect(stat('Fortitude')).toBe('+2')
  expect(stat('Dexterity (DEX)')).toBe('13 (+1)')
  expect(stat('Intelligence (INT)')).toBe('12 (+1)')
  await go('gear')
  use('Fixer')
  await go('overview')
  expect(conditions().match(/Suppressed/g)).toHaveLength(2)
  expect(stat('Fortitude')).toBe('+4')
  expect(stat('Intelligence (INT)')).toBe('14 (+2)')
  dismiss('Fixer')
  expect(stat('Fortitude')).toBe('+2')
  await go('gear')
  const select = sheet.querySelector('[name="recovery"]')
  click(select.closest('details').querySelector('summary'))
  changeValue(select, [...select.options].find(option => option.textContent.includes('Med-X')).value)
  click(select.form.querySelector('[type="submit"]'))
  await go('overview')
  expect(stat('Fortitude')).toBe('+4')
  expect(stat('Dexterity (DEX)')).toBe('14 (+2)')
  expect(stat('Intelligence (INT)')).toBe('12 (+1)')
  expect(conditions()).toContain('Recovered from Med-X')
})

test('food and drink decrement inventory without creating stat modifiers', async () => {
  const names = ['Canteen of water', 'Water flask', 'Skin of water', 'Skin of milk',
    'Food for one week', 'Rations for one week', 'Scavenged food for one week', 'Suitable food for one week']
  const { use, go, conditions } = await session(names)
  for (const name of names) use(name)
  expect(saved().inventory.every(row => row.quantity === 0)).toBe(true)
  await go('overview')
  expect(conditions()).toContain('No active conditions')
})

// Drugs in the Wasteland, PDF pp. 1–2, with FALLOUT-01 and DRUGS-04.
// A roll of 100 avoids addiction even for Jet. d8 rolls give 8.
test.each([
  ['After Burner', 60, { Strength: '15 (+2)', Dexterity: '15 (+2)' }],
  ['Buffout', 1440, { Strength: '16 (+3)', Dexterity: '16 (+3)', Constitution: '15 (+2)', 'Max HP': '27' }],
  ['Jet', 300, { Strength: '15 (+2)', Dexterity: '15 (+2)', Speed: '40 ft' }],
  ['Mentats', 1440, { Intelligence: '16 (+3)', Charisma: '10 (+0)' }],
  ['Orange Mentats', 1440, { Intelligence: '16 (+3)', Wisdom: '12 (+1)', Charisma: '9 (−1)' }],
  ['Cherry Mentats', 360, { Charisma: '10 (+0)' }],
  ['Psycho', 360, { Strength: '17 (+3)', Dexterity: '17 (+3)', Intelligence: '11 (+0)', Defense: '15' }],
  ['Psychobuff', 60, { Strength: '17 (+3)', Constitution: '14 (+2)', 'Temporary HP': '8' }],
])('%s applies its profile until its dose ends', async (name, durationMinutes, stats) => {
  const { go, use, stat, end } = await session([name])
  vi.spyOn(Math, 'random').mockReturnValue(0.99)
  use(name)
  await go('overview')
  expect(saved().inventory[0].quantity).toBe(0)
  expect(saved().conditions).toMatchObject([{ name, durationMinutes }])
  for (const [label, value] of Object.entries(stats)) expect(stat(label)).toBe(value)
  end(name)
  expect(saved().conditions).toEqual([])
  expect(stat('Current HP')).toBe('18')
  expect(stat('Max HP')).toBe('24')
})

test('Healing Powder heals once and its attack and skill penalties expire together', async () => {
  const { sheet, go, use, stat, skill, end } = await session(['Healing Powder'], 12)
  vi.spyOn(Math, 'random').mockReturnValue(0.99)
  use('Healing Powder')
  await go('overview')
  expect(stat('Current HP')).toBe('20')
  await go('combat')
  expect(sheet.querySelector('.stats').textContent).toContain('Melee+3')
  await go('skills')
  expect(skill('Search').textContent).toContain('+5')
  await go('overview')
  end('Healing Powder')
  expect(stat('Current HP')).toBe('20')
  await go('combat')
  expect(sheet.querySelector('.stats').textContent).toContain('Melee+4')
  await go('skills')
  expect(skill('Search').textContent).toContain('+6')
})

test.each([
  ['Super Stimpack', 2, 20, 17],
  ['Trauma Pack', 2, 24, 17],
  ['Ultra Stimpack', 12, 24, 18],
])('%s heals immediately and resolves its delayed loss only once', async (name, before, healed, after) => {
  const { go, use, stat, end } = await session([name], before)
  vi.spyOn(Math, 'random').mockReturnValue(0.99)
  use(name)
  await go('overview')
  expect(stat('Current HP')).toBe(String(healed))
  end(name)
  expect(stat('Current HP')).toBe(String(after))
  expect(saved().conditions).toEqual([])
  await go('gear')
  await go('overview')
  expect(stat('Current HP')).toBe(String(after))
})

// Core Rulebook PDF p. 143. At level 3 the +2 CON modifier change gives
// 6 normal HP. A 10 must fail the DC 15 save after that bonus wears off.
test.each([[0.45, '14', '12'], [0.99, '24', '18']])('Mutie resolves its Fortitude save once on expiry (random %s)', async (random, total, hp) => {
  const { go, use, stat, end, sheet } = await session(['Mutie'])
  vi.spyOn(Math, 'random').mockReturnValue(random)
  use('Mutie')
  await go('overview')
  expect(stat('Constitution')).toBe('16 (+3)')
  expect(stat('Intelligence')).toBe('10 (+0)')
  expect(stat('Current HP')).toBe('24')
  expect(stat('Fortitude')).toBe('+6')
  end('Mutie')
  expect(stat('Constitution')).toBe('12 (+1)')
  expect(stat('Fortitude')).toBe('+4')
  const save = [...sheet.querySelectorAll('.roll-entry')].find(row => row.textContent.includes('Fortitude DC 15'))
  expect(save.querySelector('strong').textContent).toBe(total)
  expect(stat('Current HP')).toBe(hp)
  expect(saved().conditions).toEqual([])
})

test('Rad-X stacks to +10 on radiation saves only and each dose expires separately', async () => {
  const { go, use, stat, action, sheet, end } = await session(['Rad-X'], 18, 6)
  vi.spyOn(Math, 'random').mockReturnValue(0)
  for (let dose = 0; dose < 6; dose++) use('Rad-X')
  await go('overview')
  expect(saved().conditions).toHaveLength(6)
  for (const total of ['15', '15', '13']) {
    expect(stat('Fortitude')).toBe('+4')
    action('Roll Fortitude versus radiation')
    expect(sheet.querySelector('.roll-entry strong').textContent).toBe(total)
    end('Rad-X')
  }
})

test('each Voodoo Plus dose loses its own temporary HP and causes its own crash', async () => {
  const { go, use, stat, end } = await session(['Voodoo Plus'], 18, 2)
  vi.spyOn(Math, 'random').mockReturnValue(0.99)
  use('Voodoo Plus')
  use('Voodoo Plus')
  await go('overview')
  expect(saved().conditions.map(c => c.temporaryHp)).toEqual([16, 16])
  expect(stat('Dexterity')).toBe('17 (+3)')
  end('Voodoo Plus')
  expect(stat('Dexterity')).toBe('14 (+2)')
  expect(saved().conditions.filter(c => c.temporaryHp != null)).toHaveLength(1)
  end('Voodoo Plus')
  expect(saved().conditions.map(c => [c.kind, c.durationMinutes])).toEqual([['crash', 60], ['crash', 60]])
  expect(stat('Dexterity')).toBe('8 (−1)')
  end('Voodoo Plus crash')
  end('Voodoo Plus crash')
  expect(stat('Dexterity')).toBe('14 (+2)')
  expect(stat('Current HP')).toBe('18')
})

test('RadAway addiction penalizes radiation saves separately from timed withdrawal', async () => {
  const { go, use, stat, action, sheet } = await session(['RadAway'])
  await go('combat')
  const radiation = sheet.querySelector('[name="radiationDamage"]')
  changeValue(radiation, '2')
  click(radiation.form.querySelector('[type="submit"]'))
  await go('overview')
  expect(stat('Constitution')).toBe('10 (+0)')
  await go('gear')
  vi.spyOn(Math, 'random').mockReturnValue(0)
  use('RadAway')
  await go('overview')
  expect(saved().inventory[0].quantity).toBe(0)
  expect(stat('Constitution')).toBe('12 (+1)')
  expect(stat('Current HP')).toBe('18')
  expect(stat('Fortitude')).toBe('+4')
  action('Roll Fortitude versus radiation')
  expect(sheet.querySelector('.roll-entry strong').textContent).toBe('0')
  const addiction = saved().conditions.find(c => c.kind === 'addiction')
  expect(addiction.reuseIntervalHours).toBe(24)
  action('Start withdrawal for ' + addiction.name)
  expect(stat('Fortitude')).toBe('+2')
  expect(saved().conditions.find(c => c.kind === 'withdrawal').durationMinutes).toBe(120)
  expect(sheet.querySelector('[aria-label^="Start withdrawal"]')).toBeNull()
})

// DRUGS-02, drugs.pdf p. 1. Buffout gives Rowan a +5 Fortitude save,
// enough for a treated DC 25 save with a natural 20.
test('daily recovery keeps progress on failure, resets on reuse and ends after five successes', async () => {
  const { go, use, action, conditions, sheet } = await session(['Buffout'], 18, 2)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  use('Buffout')
  await go('overview')
  const addiction = () => saved().conditions.find(c => c.kind === 'addiction')
  const name = addiction().name
  expect(addiction().reuseIntervalHours).toBe(168)
  action('Resist reuse with Will DC 25 for ' + name)
  expect(saved().inventory[0].quantity).toBe(1)
  const treatedSave = () => {
    action('Treat Injury DC 20 succeeded today for ' + name)
    action('Daily Fortitude save DC 25 for ' + name)
  }
  random.mockReturnValue(0.99)
  treatedSave()
  expect(addiction().successes).toBe(1)
  random.mockReturnValue(0)
  action('Daily Fortitude save DC 30 for ' + name)
  expect(addiction().successes).toBe(1)
  await go('gear')
  use('Buffout')
  await go('overview')
  expect(addiction().successes).toBe(0)
  random.mockReturnValue(0.99)
  for (let day = 1; day <= 5; day++) treatedSave()
  expect(addiction()).toBeUndefined()
  expect(conditions()).toContain('Recovered from Buffout')
  click(sheet.querySelector('[aria-label^="Resist reuse with Will DC 20"]'))
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Will')
})
