// @vitest-environment jsdom
import React, { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './character-sheet.jsx'
import { StartingGear } from './starting-gear.jsx'
import { loadCharacter, savedCharacters } from '../character-storage.js'

const dialogPrototype = HTMLDialogElement.prototype
const needsDialogMethods = !dialogPrototype.showModal
beforeEach(() => {
  if (!needsDialogMethods) return
  dialogPrototype.showModal = function () { this.open = true }
  dialogPrototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(() => {
  if (!needsDialogMethods) return
  delete dialogPrototype.showModal
  delete dialogPrototype.close
})

test('creates and restores a first-level character from the sheet', () => {
  const page = render(<CharacterSheet storage={localStorage} />)
  const button = name => [...page.querySelectorAll('button')].find(element => element.textContent === name)
  const field = name => [...page.querySelectorAll('label')].find(label =>
    [...label.childNodes].some(node => node.nodeType === 3 && node.nodeValue.trim() === name))
    ?.querySelector('input, select, textarea')
  const choose = (label, value) => changeValue(field(label), String(value))

  click(button('Create character'))
  choose('Character name', 'June Mercer')
  choose('Age in years', 25)
  choose('Human background', 'Outsider')
  click(button('Continue'))

  const budget = () => page.querySelector('.creation-budget')?.textContent
  const error = () => page.querySelector('[role="alert"]')?.textContent
  expect(budget()).toBe('30 points available · 0 spent · 30 total')
  choose('Strength', 18)
  expect(budget()).toBe('14 points available · 16 spent · 30 total')
  choose('Dexterity', 18)
  expect(budget()).toBe('2 points over budget · 32 spent · 30 total')
  click(button('Continue'))
  expect(error()).toContain('Remove 2 ability points')
  expect(page.textContent.match(/Remove 2 ability points/g)).toHaveLength(1)
  expect(document.activeElement).toBe(page.querySelector('[role="alert"]'))
  click(page.querySelector('[role="alert"] a'))
  expect(document.activeElement.id).toBe('creation-abilities')
  for (const [label, score] of Object.entries({
    Strength: 16, Dexterity: 12, Constitution: 14, Intelligence: 14, Wisdom: 10, Charisma: 10,
  })) choose(label, score)
  choose('Charisma', 9)
  click(button('Continue'))
  expect(error()).toContain('remaining 1 ability point')
  choose('Charisma', 10)
  expect(budget()).toBe('0 points available · 30 spent · 30 total')
  click(button('Continue'))

  choose('First-level class', 'Strong')
  choose('Starting talent', 'Extreme Effort')
  click(button('Continue'))
  choose('Starting occupation', 'Military')
  click(field('Climb'))
  click(field('Demolitions'))
  choose('Occupation bonus feat', 'Brawl')
  click(button('Continue'))

  click(button('Continue'))
  expect(error()).toContain('both starting feats')
  expect(page.textContent.match(/Record both starting feats/g)).toHaveLength(1)
  const browse = button('Browse starting feat 1')
  click(browse)
  expect(page.querySelector('dialog').open).toBe(true)
  expect(document.activeElement).toBe(field('Search starting feat 1 options'))
  click(button('Close'))
  expect(page.querySelector('dialog')).toBeNull()
  expect(document.activeElement).toBe(browse)
  click(browse)
  choose('Search starting feat 1 options', 'toughness')
  click(button('Choose Toughness'))
  expect(page.querySelector('dialog')).toBeNull()
  expect(document.activeElement).toBe(field('Starting feat 1'))
  expect(field('Starting feat 1').value).toBe('Toughness')
  choose('Starting feat 1', 'Dodge')
  choose('Starting feat 2', 'Improved Initiative')
  click(button('Continue'))
  expect(error()).toContain('Dodge requires DEX at least 13')
  click(page.querySelector('[href="#creation-feats"]:is([role="alert"] *)'))
  expect(document.activeElement.id).toBe('creation-feats')
  choose('Starting Wealth 2d4 roll (optional)', 4)
  expect(error()).toContain('Dodge requires DEX at least 13')
  choose('Starting feat 1', 'Unlisted Feat')
  click(button('Continue'))
  expect(error()).toContain('Choose a listed feat')
  choose('Starting feat 1', 'Toughness')
  const ranks = name => page.querySelector(`[aria-label="${name} purchased ranks"]`)
  choose('Filter skills', ' ClAsS ')
  expect(ranks('Climb')).not.toBeNull()
  expect(ranks('Demolitions')).not.toBeNull()
  expect(ranks('Balance')).toBeNull()
  changeValue(ranks('Climb'), '4')
  choose('Filter skills', 'CROSS')
  expect(ranks('Climb')).toBeNull()
  expect(ranks('Demolitions')).toBeNull()
  expect(ranks('Balance')).not.toBeNull()
  choose('Filter skills', 'climb')
  expect(ranks('Climb').value).toBe('4')
  expect(ranks('Balance')).toBeNull()
  choose('Filter skills', '')
  expect(ranks('Balance')).not.toBeNull()
  for (const name of ['Demolitions', 'Jump', 'Handle Animal']) changeValue(ranks(name), '4')
  changeValue(ranks('Repair'), '3')
  click(button('Continue'))
  expect(error()).toContain('remaining 1 skill point')
  changeValue(ranks('Repair'), '4')
  changeValue(ranks('Balance'), '0.5')
  click(button('Continue'))
  expect(error()).toContain('Remove 1 skill point')
  changeValue(ranks('Balance'), '0')
  choose('Additional GM-approved gear (one item per line)', 'Canteen')
  const openGear = button('Choose starting gear package')
  click(openGear)
  const gearDialog = () => page.querySelector('.starting-gear-dialog')
  const gearSlot = name => gearDialog().querySelector(`[aria-label="${name}"]`)
  expect(gearDialog().open).toBe(true)
  expect(document.activeElement.textContent).toContain('Outsider')
  expect(button('Apply starting gear').disabled).toBe(true)
  changeValue(gearSlot('Firearm'), 'medium-bolt-action-hunting-rifle')
  click(button('Close'))
  expect(document.activeElement).toBe(openGear)
  expect(page.querySelector('[aria-label="Applied starting gear"]')).toBeNull()
  click(openGear)
  expect(gearSlot('Firearm').value).toBe('medium-bolt-action-hunting-rifle')
  changeValue(gearSlot('Water container'), 'water-flask')
  changeValue(gearDialog().querySelector('input[type="number"]'), '2')
  click(button('Apply starting gear'))
  expect(gearDialog()).toBeNull()
  expect(document.activeElement.textContent).toBe('Edit starting gear package')
  click(button('Continue'))
  expect(document.activeElement.textContent).toBe('Review')
  expect(page.textContent).toContain('Climb · 4 purchased · 0 granted · +1 occupation competence')
  expect(page.textContent).toContain('Medium Bolt-Action Hunting Rifle · 2/3 loaded')
  click(button('Edit occupation'))
  expect(document.activeElement.textContent).toBe('Occupation')
  choose('Starting occupation', 'Blue Collar')
  expect(field('Climb').checked).toBe(true)
  click(field('Craft (electronic)'))
  click(field('Craft (mechanical)'))
  click(button('Return to review'))
  expect(page.textContent).toContain('Adjust purchased ranks for Demolitions')
  click(button('Create character'))
  expect(document.activeElement).toBe(page.querySelector('[role="alert"]'))
  expect(ranks('Demolitions').value).toBe('4')
  click(button('Back'))
  choose('Starting occupation', 'Military')
  expect(field('Climb').checked).toBe(true)
  click(field('Demolitions'))
  choose('Occupation bonus feat', 'Brawl')
  click(button('Continue'))
  expect(ranks('Demolitions').value).toBe('4')
  click(button('Continue'))
  click(button('Create character'))

  expect(page.querySelector('h1').textContent).toBe('June Mercer')
  expect(page.textContent).not.toContain('Sample character')
  const saved = loadCharacter(localStorage)
  expect(saved).toMatchObject({
    name: 'June Mercer', level: 1, hp: 13, actionPoints: 5, occupation: 'Military',
    classes: [{ name: 'Strong', levels: 1 }],
  })
  expect(saved.play).toContainEqual(['Initiative', '+5'])
  expect(saved.inventory).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Canteen' }),
    expect.objectContaining({ name: 'Water flask' }),
    expect.objectContaining({ name: 'Medium Bolt-Action Hunting Rifle', capacity: 3, loaded: 2 }),
    expect.objectContaining({ quantity: 6, stockType: 'ammunition' }),
  ]))
  expect(saved.skills).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Climb', ranks: 4 })]))

  click(button('Create character'))
  choose('Character name', 'Ash')
  choose('Species', 'Deathclaw')
  click(button('Continue'))
  click([...page.querySelectorAll('[name="ability-method"]')][1])
  expect(budget()).toBeUndefined()
  for (const label of ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma']) {
    choose(label, 12)
  }
  click(button('Continue'))
  choose('First-level class', 'Fast')
  choose('Starting talent', 'Increased Speed')
  click(button('Continue'))
  expect(page.textContent).toContain('Deathclaws start without an occupation')
  click(button('Continue'))
  choose('Starting feat 1', 'Alertness')
  choose('Starting feat 2', 'Improved Initiative')
  for (const name of ['Hide', 'Move Silently', 'Balance', 'Tumble']) changeValue(ranks(name), '4')
  click(button('Choose starting gear package'))
  changeValue(gearSlot('Carrying gear'), 'sling')
  click(button('Apply starting gear'))
  click(button('Continue'))
  click(button('Create character'))

  expect(loadCharacter(localStorage)).toMatchObject({ name: 'Ash', effectiveLevel: 4, hp: 15 })
  expect(loadCharacter(localStorage).play).toContainEqual(['Speed', '35 ft'])
  expect(loadCharacter(localStorage).inventory.map(item => item.name)).toContain('Carrying sling')
  expect(savedCharacters(localStorage).map(character => character.name)).toEqual(['June Mercer', 'Ash'])
  choose('Active character', saved.id)
  expect(page.querySelector('h1').textContent).toBe('June Mercer')
  expect(loadCharacter(localStorage).id).toBe(saved.id)
})

test('keeps an unfinished gear roll when the dialog closes and reopens', () => {
  function Fixture() {
    const [draft, setDraft] = useState({ species: 'Human', background: 'Paramilitary' })
    return <StartingGear draft={draft} update={patch => setDraft(previous => ({ ...previous, ...patch }))} />
  }

  const page = render(<Fixture />)
  const button = name => [...page.querySelectorAll('button')].find(element => element.textContent === name)
  const open = button('Choose starting gear package')
  click(open)
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.7)
  try {
    click(button('Roll d100 · Paramilitary longarm category'))
  } finally {
    random.mockRestore()
  }
  expect(page.querySelector('dialog').textContent).toContain('71 · Automatic longarm')
  click(button('Close'))
  expect(page.querySelector('[aria-label="Applied starting gear"]')).toBeNull()
  click(open)
  expect(button('Roll d100 · Paramilitary longarm category')).toBeUndefined()
  expect(page.querySelector('dialog').textContent).toContain('71 · Automatic longarm')
  const longarm = page.querySelector('[aria-label="Longarm"]')
  expect([...longarm.options].map(option => option.value)).toEqual(['', 'thompson-m1928', 'ak112'])
})
