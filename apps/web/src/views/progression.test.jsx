// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { render, changeValue, click } from '../test-dom.js'
import { listCampaignRules } from '../../../../packages/compendium/campaign-rules.js'
import { CharacterSheet } from '../pages/test-sheet.jsx'
import { sampleCharacter } from '../sample.js'
import { Progression } from './progression.jsx'
import { coreActivations } from '../../../../packages/rules/core-activations.js'
import { loadCharacter, saveCharacter } from '../character-storage.js'
import { professionGain } from '../../../../packages/rules/advancement.js'

test('shows missing benefits on older sheets and preserves recorded benefits', () => {
  const character = { ...sampleCharacter,
    feats: [{ name: 'Acrobatic', details: [['Source', 'Starting feat']] },
      { name: 'Weapon Focus (Longsword)', details: [['Source', 'Starting feat']] }],
    talents: [{ name: 'Extreme Effort', details: [['Class', 'Strong']] }],
    specialAbilities: [{ name: 'Bruiser' }, { name: 'Kamikaze', details: [['Benefit', 'Recorded benefit']] }],
  }
  const sheet = render(<Progression character={character} />)
  const entry = name => [...sheet.querySelectorAll('summary')].find(item => item.textContent === name).parentElement
  expect(entry('Acrobatic').textContent).toContain('Starting feat')
  expect(entry('Acrobatic').textContent).toContain('+2 on Jump and Tumble')
  expect(entry('Weapon Focus (Longsword)').textContent).toContain('+1 on attack rolls')
  expect(entry('Extreme Effort').textContent).toContain('Declare a full-round action')
  expect(entry('Bruiser').textContent).toContain('Gain +1 Strength in combat')
  expect(entry('Kamikaze').querySelectorAll('dd')).toHaveLength(1)
  expect(entry('Kamikaze').textContent).toContain('Recorded benefit')
})

test('records capped XP, stages and applies a level once, then restores the sheet', () => {
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  click(sheet.querySelector('.identity button'))
  click(button('Record XP'))
  changeValue(sheet.querySelector('.level-xp input'), '11000')
  expect(sheet.textContent).toContain('9,999 XP total')
  click(button('Save XP'))
  expect(loadCharacter(localStorage).xp).toBe(9999)
  choose(sheet, 'core.class.strong-hero')
  expect(button('Review level 4').disabled).toBe(true)
  changeValue(sheet.querySelector('.level-planner select'), 'STR')
  click(sheet.querySelector('.level-award summary'))
  click(sheet.querySelector('.level-award input[aria-label="Improved Extreme Effort"]'))
  const [hp, profession] = sheet.querySelectorAll('.level-draft input[type=number]')
  changeValue(hp, '5')
  changeValue(profession, '8')
  click(button('Assign languages'))
  click(button('Add language'))
  changeValue(sheet.querySelector('dialog [aria-label="Language 1"]'), 'Spanish')
  for (const mode of sheet.querySelectorAll('dialog fieldset input[type=checkbox]')) click(mode)
  expect(sheet.querySelector('dialog').textContent).toContain('2 points on languages · 3 remaining')
  click(button('Apply languages'))
  click(button('Allocate skills'))
  expect(sheet.querySelector('select[aria-label="Speak Language purchased ranks"]')).toBeNull()
  changeValue(sheet.querySelector('select[aria-label="Jump purchased ranks"]'), '3')
  expect(sheet.querySelector('dialog').textContent).toContain('5 of 5 skill points spent')
  click(button('Apply ranks'))
  const pledges = sheet.querySelector('.level-draft textarea')
  expect(pledges.value).toBe('Settlement council')
  changeValue(pledges, 'A\nB\nC\nD')
  expect(button('Review level 4').disabled).toBe(true)
  changeValue(pledges, 'A\nB')
  expect(sheet.querySelector('.level-actions').textContent).toContain('only one new allegiance')
  expect(button('Review level 4').disabled).toBe(true)
  changeValue(pledges, 'Minutemen\nSettlement council')
  expect(button('Review level 4').disabled, sheet.querySelector('.level-actions').textContent).toBe(false)
  click(button('Review level 4'))
  click(sheet.querySelector('dialog .creation-option-header button'))
  expect(loadCharacter(localStorage).level).toBe(3)
  expect(loadCharacter(localStorage).allegiances).toEqual(['Settlement council'])
  click(button('Review level 4'))
  click(button('Apply level 4'))
  expect(sheet.querySelector('.identity').textContent).toContain('Level 4 / Strong 3, Smart 1')
  const saved = loadCharacter(localStorage)
  expect(saved.allegiances).toEqual(['Minutemen', 'Settlement council'])
  expect(saved).toMatchObject({ level: 4, xp: 9999, actionPoints: 11, hp: 24 })
  expect(saved.advancementHistory.at(-1)).toMatchObject({ level: 4, actionPoints: 7 })
  expect(saved.talents.at(-1).name).toBe('Improved Extreme Effort')
  expect(saved.skills.find(skill => skill.name === 'Jump').ranks).toBe(3)
  expect(saved.languages).toContainEqual({ name: 'Spanish', spoken: true, literate: true, trained: true })
  expect(saved.saves.find(([key]) => key === 'Wealth')[1]).toBe('+5')
  expect(sheet.textContent).toContain('1 XP to go')
  expect(sheet.querySelector('.level-draft')).toBeNull()
})

test('490a-M1 progression shows Chain only when its specific proficiency was recorded', () => {
  const character = { ...sampleCharacter, species: 'Ghoul', level: 8, effectiveLevel: 8, xp: 36000, talents: [],
    classes: [{ name: 'Strong', levels: 8 }], feats: [{ name: 'Exotic Melee Weapon Proficiency', option: 'Chain' }] }
  const sheet = render(<Progression character={character} onSaveProgression={vi.fn()} />)
  choose(sheet, 'core.class.strong-hero')
  click(sheet.querySelector('.level-award input[aria-label="Weapon Focus"]'))
  expect(sheet.querySelector('.level-award .level-fields select').closest('details').open).toBe(true)
  const options = Array.from(sheet.querySelectorAll('.level-draft .level-fields select option'), o => o.value)
  expect(options).toContain('Chain')
  expect(options).not.toContain('Kama')
})

test('Mutate stages the exchange and saves the selected trait only after review', () => {
  const save = vi.fn(() => 'Saved.')
  const character = { ...sampleCharacter, level: 8, effectiveLevel: 8, xp: 36000, talents: [],
    classes: [{ name: 'Strong', levels: 8 }], specialAbilities: [{ name: 'Jinxed' }] }
  const sheet = render(<Progression character={character} onSaveProgression={save} />)
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  choose(sheet, 'core.class.strong-hero')
  for (const name of ['Melee Smash', 'Mutate']) click(sheet.querySelector('.level-award input[aria-label="' + name + '"]'))
  const [hp, profession] = sheet.querySelectorAll('.level-draft input[type=number]')
  changeValue(hp, '4')
  changeValue(profession, '5')
  click(button('Allocate skills'))
  changeValue(sheet.querySelector('select[aria-label="Jump purchased ranks"]'), '5')
  click(button('Apply ranks'))
  const [remove, add] = sheet.querySelectorAll('.level-draft fieldset select')
  changeValue(remove, 'Jinxed')
  changeValue(add, 'Tech Wizard')
  expect(button('Review level 9').disabled).toBe(true)
  changeValue(sheet.querySelectorAll('.level-draft fieldset select')[2], 'Computer Use')
  expect(button('Review level 9').disabled, sheet.querySelector('.level-actions').textContent).toBe(false)
  click(button('Review level 9'))
  expect(sheet.querySelector('dialog').textContent).toContain('Jinxed → Tech Wizard')
  expect(save).not.toHaveBeenCalled()
  click(button('Apply level 9'))
  expect(save.mock.calls[0][0].specialAbilities[0]).toMatchObject({ name: 'Tech Wizard', option: 'Computer Use' })
  expect(character.specialAbilities[0].name).toBe('Jinxed')
})

test('uses new Profession ranks even on a failed Wealth check', () => {
  expect(professionGain(5, 4, [{ name: 'Profession', ranks: 6 }])).toBe(2)
  expect(professionGain(5, 10, [])).toBe(2)
  expect(professionGain(5, null, [])).toBeNull()
})

test('only eligible advanced classes open a draft and selected features survive review', async () => {
  const save = vi.fn(() => 'Saved.')
  const character = { ...sampleCharacter, xp: 6000, classes: [{ name: 'Strong', levels: 3 }],
    skills: [{ name: 'Knowledge (tactics)', ranks: 3 }] }
  const sheet = render(<Progression character={character} onSaveProgression={save}
    loadRules={async () => listCampaignRules()} />)
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  await act(async () => button('Include advanced classes').click())
  choose(sheet, 'core.class.infiltrator')
  expect(sheet.querySelector('.level-requirements').textContent).toContain('Missing Hide')
  expect(sheet.querySelector('.level-draft')).toBeNull()
  choose(sheet, 'core.class.soldier')
  expect(sheet.querySelector('.level-requirements').textContent).toContain('Eligible')
  expect(sheet.querySelector('.level-draft').textContent).toContain('Weapon Focus')
  changeValue(sheet.querySelector('.level-planner select'), 'STR')
  changeValue(sheet.querySelector('.level-draft select'), 'Unarmed strike')
  const [hp, profession] = sheet.querySelectorAll('.level-draft input[type=number]')
  changeValue(hp, '3')
  changeValue(profession, '4')
  click(button('Allocate skills'))
  changeValue(sheet.querySelector('select[aria-label="Climb purchased ranks"]'), '7')
  click(button('Apply ranks'))
  expect(button('Review level 4').disabled, sheet.querySelector('.level-actions').textContent).toBe(false)
  click(button('Review level 4'))
  expect(sheet.querySelector('dialog').textContent).toContain('Unarmed strike')
  expect(save).not.toHaveBeenCalled()
  click(button('Apply level 4'))
  const updated = save.mock.calls[0][0]
  expect(updated.specialAbilities.at(-1)).toMatchObject({ name: 'Weapon Focus', option: 'Unarmed strike' })
  expect(updated.feats.at(-1)).toMatchObject({ name: 'Weapon Focus', option: 'Unarmed strike' })
})

const prototype = HTMLDialogElement.prototype
const needsMethods = !prototype.showModal
beforeEach(() => {
  if (!needsMethods) return
  prototype.showModal = function () { this.open = true }
  prototype.close = function (value = '') {
    this.returnValue = value
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(() => {
  if (!needsMethods) return
  delete prototype.showModal
  delete prototype.close
})

function choose(planner, id) {
  const trigger = planner.querySelector('.level-class-open')
  click(trigger)
  click(planner.querySelector('dialog input[value="' + id + '"]'))
  click(planner.querySelector('dialog .creation-primary'))
  expect(document.activeElement).toBe(trigger)
}

test('filters talent trees independently of a simultaneous general feat without saving', () => {
  const character = { ...sampleCharacter, level: 2, classes: [{ name: 'Strong', levels: 2 }] }
  const original = structuredClone(character)
  const sheet = render(<Progression character={character} />)
  const planner = sheet.querySelector('.level-planner')
  choose(planner, 'core.class.strong-hero')
  const [talents, general] = planner.querySelectorAll('.character-options')
  expect(talents.querySelector('summary').textContent).toBe('Strong Hero talent12 options')
  expect(general.querySelector('summary').textContent).toContain('General feat')
  click(talents.querySelector('summary'))
  changeValue(talents.querySelector('input[type=search]'), 'extreme effort talent tree')
  expect(talents.querySelectorAll('[data-status]')).toHaveLength(3)
  expect(talents.querySelector('[data-status=blocked]').textContent).toContain('Needs Improved Extreme Effort')
  click(talents.querySelector('input[type=checkbox]'))
  expect(talents.querySelectorAll('[data-status]')).toHaveLength(1)
  const improved = talents.querySelector('[data-status=available]')
  click(improved.querySelector('summary'))
  expect(improved.open).toBe(true)
  expect(improved.textContent).toContain('Requirements · Extreme Effort')
  expect(improved.textContent).toContain('+4 total')
  expect(improved.textContent).toContain('Core Rulebook.pdf')
  expect(general.textContent).toContain('Showing 157 of 157')
  choose(planner, 'core.class.fast-hero')
  expect(planner.querySelector('input[type=search]').value).toBe('')
  expect(planner.querySelector('.character-options').textContent).toContain('Ghostwalker 1')
  expect(planner.textContent).not.toContain('Extreme Effort')
  expect(character).toEqual(original)
  expect(localStorage.length).toBe(0)
})

test('inspects class and general feats with separate filters and clears them on class changes', () => {
  const character = { ...sampleCharacter, level: 2, classes: [{ name: 'Strong', levels: 1 }, { name: 'Smart', levels: 1 }] }
  const original = structuredClone(character)
  const sheet = render(<Progression character={character} />)
  const planner = sheet.querySelector('.level-planner')
  choose(planner, 'core.class.strong-hero')
  const [bonus, general] = planner.querySelectorAll('.character-options')
  expect(bonus.querySelector('summary').textContent).toBe('Strong Hero bonus feat13 options')
  expect(general.querySelector('summary').textContent).toBe('General feat157 options')
  click(bonus.querySelector('summary'))
  changeValue(bonus.querySelector('input[type=search]'), ' cleAVE ')
  expect(bonus.querySelectorAll('[data-status]')).toHaveLength(2)
  const cleave = bonus.querySelector('[data-status=review]')
  click(cleave.querySelector('summary'))
  expect(cleave.open).toBe(true)
  expect(cleave.textContent).toContain('Power Attack from the other feat choice')
  expect(cleave.textContent).toContain('Core Rulebook.pdf · PDF 82')
  click(bonus.querySelector('input[type=checkbox]'))
  expect(bonus.textContent).toContain('No matches')
  changeValue(bonus.querySelector('input[type=search]'), 'athletic')
  expect(bonus.querySelector('[data-status=available]').textContent).toContain('Athletic')
  expect(general.textContent).toContain('Showing 157 of 157')
  choose(planner, 'core.class.smart-hero')
  expect(planner.querySelector('input[type=search]').value).toBe('')
  expect(planner.querySelector('input[type=checkbox]').checked).toBe(false)
  click([...planner.querySelectorAll('button')].find(button => button.textContent === 'Reset preview'))
  expect(planner.querySelector('.character-options')).toBeNull()
  expect(character).toEqual(original)
  expect(localStorage.length).toBe(0)
})

test('shows multiclass levels, unrecorded XP, feats, talents and the selected FX option', () => {
  const sheet = render(<Progression character={{ ...sampleCharacter, fx: [{ name: 'Sample FX', option: 'Arcane' }] }} />)
  const classes = [...sheet.querySelectorAll('.held-classes summary')]
  expect(classes.map(node => [...node.children].map(child => child.textContent))).toEqual([['Strong', '2 levels'], ['Smart', '1 level']])
  click(classes[0])
  expect(classes[0].parentElement.open).toBe(true)
  expect(classes[0].parentElement.textContent).toContain('Base attack+2')
  const xp = sheet.querySelector('.total:nth-child(2)')
  expect(xp.querySelector('span').textContent).toBe('Experience points')
  expect(xp.querySelector('strong').textContent).toBe('Not recorded')
  expect([...sheet.querySelectorAll('h3')].map(node => node.textContent)).toEqual([
    'Classes', 'Preview level 4', 'Feats', 'Talents', 'Special abilities', 'FX abilities',
  ])
  const fx = [...sheet.querySelectorAll('summary')].at(-1)
  expect(fx.querySelector('span').textContent).toBe('Sample FX')
  expect(fx.querySelector('strong').textContent).toBe('Arcane')
  expect(sheet.textContent).toContain('Arcane spells')
  expect(sheet.textContent).toContain('2 ranks')
})

test('opens from the class summary, previews multiclass gains and resets without saving', () => {
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  click(sheet.querySelector('.identity button'))
  const planner = sheet.querySelector('.level-planner')
  const ability = planner.querySelector('select')
  expect(sheet.textContent).toContain('6,000')
  choose(planner, 'core.class.strong-hero')
  expect(planner.textContent).toContain('Strong · Level 3')
  expect(planner.textContent).toContain('Action points+7 (11 available)')
  expect(sheet.querySelector('.level-comparison tbody tr').textContent).toBe('Base attack+2+3+1')
  choose(planner, 'core.class.fast-hero')
  expect(planner.textContent).toContain('Fast · Level 1')
  changeValue(ability, 'INT')
  click([...planner.querySelectorAll('button')].find(b => b.textContent === 'Reset preview'))
  expect(planner.querySelector('.level-class-open').textContent).toBe('Choose class')
  expect(ability.value).toBe('')
  expect(sheet.querySelector('.level-gains')).toBeNull()
  expect(sheet.querySelector('.identity').textContent).toContain('Level 3 / Strong 2, Smart 1')
  expect(localStorage.length).toBe(0)
})

test('shows imported checks and the reason for review through the advanced class preview', async () => {
  const character = { ...sampleCharacter, classes: [{ name: 'Road Warrior', levels: 2 }], level: 2,
    feats: [{ name: 'Great Fortitude' }] }
  const sheet = render(<Progression character={character} loadRules={async () => listCampaignRules()} />)
  await act(async () => sheet.querySelector('.level-planner button').click())
  choose(sheet, 'apocalypse.class.road-warrior')
  const list = sheet.querySelector('.character-options')
  click(list.querySelector('summary'))
  changeValue(list.querySelector('input[type=search]'), 'mutation immunity')
  expect(list.querySelector('[data-status=review]').textContent).toContain('Character information required')
  expect(list.textContent).toContain('Confirm no mutations')
  expect(list.textContent).toContain('PDF 59')
})

test('keeps basics usable when offline, retries, and labels advanced prerequisites', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(listCampaignRules())
  const sheet = render(<Progression character={sampleCharacter} loadRules={load} />)
  click(sheet.querySelector('.level-class-open'))
  const dialog = sheet.querySelector('dialog')
  expect(load).not.toHaveBeenCalled()
  await act(async () => dialog.querySelector('.text-button').click())
  expect(dialog.querySelectorAll('input[type=radio]')).toHaveLength(6)
  click(dialog.querySelector('[aria-label="Smart"]'))
  await act(async () => dialog.querySelector('[role="alert"] button').click())
  expect(document.activeElement).toBe(dialog.querySelector('input[type=search]'))
  expect(dialog.querySelectorAll('input[type=radio]')).toHaveLength(52)
  expect(dialog.querySelector('[aria-label="Smart"]').checked).toBe(true)
  expect(dialog.textContent).toContain('Advanced and prestige classes · 46')
  changeValue(dialog.querySelector('input[type=search]'), 'knowledge (tactics) 3 ranks')
  const soldier = dialog.querySelector('[aria-label="Soldier"]')
  expect(soldier.closest('.option-row').textContent).toContain('Requirements not met')
  click(soldier)
  click(dialog.querySelector('.creation-primary'))
  expect(sheet.textContent).toContain('Requirements not met')
  expect(sheet.textContent).toContain('Base attack bonus +3 · current 2')
  render(<Progression character={{ ...sampleCharacter, id: 'another', xp: 0 }} loadRules={load} />)
  expect(sheet.querySelector('.level-class-open').textContent).toBe('Choose class')
  expect(sheet.textContent).toContain('6,000 XP to go')
})

test('compares projections, searches by feature and cancels staged changes without clearing the prior preview', () => {
  const sheet = render(<Progression character={sampleCharacter} />)
  choose(sheet, 'core.class.fast-hero')
  const before = sheet.querySelector('.level-gains').textContent
  const trigger = sheet.querySelector('.level-class-open')
  click(trigger)
  const dialog = sheet.querySelector('dialog')
  const search = dialog.querySelector('input[type=search]')
  expect(document.activeElement).toBe(search)
  expect(dialog.querySelector('[aria-label="Fast"]').checked).toBe(true)
  expect([...dialog.querySelectorAll('h5')].map(h => h.textContent)).toEqual(['Continue a class · 2', 'New basic class · 4'])
  for (const name of ['Strong', 'Fast']) {
    const row = dialog.querySelector('[aria-label="' + name + '"]').closest('.option-row')
    click(row.querySelector('summary'))
    expect(row.textContent).toContain('Skill points')
    expect(row.textContent).toContain('Base attack')
    expect(row.textContent).toContain('Core Rulebook.pdf')
  }
  expect(dialog.querySelectorAll('details[open]')).toHaveLength(2)
  changeValue(search, 'bonus feat')
  const smart = dialog.querySelector('[aria-label="Smart"]')
  click(smart)
  act(() => smart.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
  expect(document.activeElement).toBe(dialog.querySelector('.creation-primary'))
  expect(dialog.querySelector('.level-class-footer').textContent).toContain('Smart · Level 2')
  click(dialog.querySelector('.creation-option-header button'))
  expect(document.activeElement).toBe(trigger)
  expect(sheet.querySelector('.level-gains').textContent).toBe(before)
  expect(localStorage.length).toBe(0)
})

test.each([undefined, '   ', false, 123])('restores legacy Charm option %j from the sheet without spending a talent', option => {
  const character = { ...sampleCharacter, id: 'legacy', created: true,
    classes: [{ name: 'Charismatic', levels: 3 }], talents: [{ name: 'Charm', option }, { name: 'Charm', option: 'Women' }] }
  expect(saveCharacter(localStorage, character)).toContain('Saved')
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  const button = text => [...sheet.querySelectorAll('button')].find(b => b.textContent === text)
  click(button('Restore missing Charm choice in Progression'))
  const input = sheet.querySelector('input[list="restore-genders"]')
  const confirmed = input.form.querySelector('input[type=checkbox]')
  changeValue(input, ' woman ')
  click(confirmed)
  expect(button('Restore Charm').disabled).toBe(true)
  changeValue(input, 'All genders')
  expect(confirmed.checked).toBe(false)
  click(confirmed)
  click(button('Restore Charm'))
  expect(button('Restore Charm')).toBeUndefined()
  const saved = loadCharacter(localStorage)
  expect(saved.talents.map(t => t.option)).toEqual(['All genders', 'Women'])
  expect(coreActivations(saved).find(a => a.id === 'core.charm-all').effects[0].value).toBe(1)
})
