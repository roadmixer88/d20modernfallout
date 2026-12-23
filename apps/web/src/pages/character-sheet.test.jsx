// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sections, sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'

function tab(sheet, label) {
  return [...sheet.querySelectorAll('.tabs button')].find(button => button.textContent === label)
}

async function openSkills(button) {
  await act(async () => button.click())
  await act(async () => { await import('../views/skills.jsx') })
}

function summary(sheet, label) {
  return [...sheet.querySelectorAll('summary')].find(node => node.querySelector('span')?.textContent === label)
}

function overviewRow(sheet, label) {
  return [...sheet.querySelectorAll('.overview-row-summary')].find(node =>
    [...node.querySelectorAll('span')].some(span => span.textContent === label))
}

function save(sheet, id, value) {
  const control = sheet.querySelector(id)
  changeValue(control, value)
  click(control.form.querySelector('[type="submit"]'))
}

test('a transient failed read cannot replace stored sample data after access recovers', () => {
  const raw = JSON.stringify({ hp: 7, notes: 'Keep these' })
  const key = 'd20-modern-fallout-rowan-v1'
  localStorage.setItem(key, raw)
  let failed = false
  const storage = {
    getItem(name) {
      if (!failed && name === key) {
        failed = true
        throw new Error('temporary failure')
      }
      return localStorage.getItem(name)
    },
    setItem: vi.fn((name, value) => localStorage.setItem(name, value)),
  }
  const sheet = render(<CharacterSheet storage={storage} />)
  expect(sheet.querySelector('.creation-entry [role=status]').textContent).toMatch(/session only/i)
  save(sheet, '#edit-hp', '14')
  expect(sheet.querySelector('#edit-hp').value).toBe('14')
  expect(sheet.querySelector('#edit-hp').form.textContent).toMatch(/session only/i)
  click(sheet.querySelector('[aria-label="Roll Initiative"]'))
  expect(sheet.querySelector('.creation-entry [role=status]').textContent).toMatch(/session only/i)
  expect(storage.setItem).not.toHaveBeenCalled()
  expect(localStorage.getItem(key)).toBe(raw)
})

test('a damaged active member leaves the valid roster usable for the session across switches', () => {
  const key = 'd20-modern-fallout-created-v1'
  const incomplete = { id: 'bad', created: true, name: 'Incomplete', abilities: [], classes: [], inventory: [] }
  const records = ['first', 'second'].map(id => ({ ...sampleCharacter, created: true, id, name: id }))
  const raw = JSON.stringify({ activeId: incomplete.id, characters: [incomplete, ...records] })
  localStorage.setItem(key, raw)
  const sheet = render(<CharacterSheet />)
  const selector = sheet.querySelector('.creation-entry select')
  expect(selector.value).toBe('first')
  expect(selector.options).toHaveLength(2)
  save(sheet, '#edit-hp', '13')
  changeValue(selector, 'second')
  expect(sheet.querySelector('.creation-entry [role=status]').textContent).toMatch(/session only/i)
  changeValue(selector, 'first')
  expect(sheet.querySelector('#edit-hp').value).toBe('13')
  expect(localStorage.getItem(key)).toBe(raw)
})

test('navigates every section with persistent identity and active state', async () => {
  const sheet = render(<CharacterSheet />)
  for (const [key, label] of Object.entries(sections)) {
    if (key === 'skills') await openSkills(tab(sheet, label))
    else await act(async () => tab(sheet, label).click())
    expect(sheet.querySelector('h1').textContent).toBe('Rowan Vale')
    expect(sheet.querySelector('[aria-current]').textContent).toBe(label)
    expect(sheet.querySelector('#section').value).toBe(key)
    expect(sheet.querySelector('#section-heading').textContent).toBe(label)
    expect(document.activeElement).toBe(sheet.querySelector('#section-heading'))
  }
})

test('carries overview search into Skills and retains filters during navigation', async () => {
  const sheet = render(<CharacterSheet />)
  const preview = sheet.querySelector('#preview-query')
  changeValue(preview, 'tumble')
  await openSkills(preview.form.querySelector('[type=submit]'))
  const search = sheet.querySelector('#skill-search')
  const filter = sheet.querySelector('#skill-filter')
  expect(document.activeElement).toBe(search)
  expect(summary(sheet, 'Tumble')).toBeDefined()
  expect(summary(sheet, 'Survival')).toBeUndefined()
  const panel = sheet.querySelector('.skills-panel')
  expect(panel.querySelector('input, select, button, summary')).toBe(search)
  const results = panel.querySelector('.skill-list')
  const shortcuts = panel.querySelectorAll('.skill-shortcuts > button')
  expect(shortcuts).toHaveLength(2)
  for (const [index, selector] of ['.skill-activities', '.skill-facilities'].entries()) {
    const activity = panel.querySelector(selector)
    expect(results.compareDocumentPosition(activity) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(activity.open).toBe(false)
    click(shortcuts[index])
    expect(activity.open).toBe(true)
    if (selector === '.skill-facilities') expect(activity.textContent).toContain('To start a workshop project')
    expect(document.activeElement).toBe(activity.querySelector('summary'))
    click(activity.querySelector('.skill-return'))
    expect(activity.open).toBe(false)
    expect(document.activeElement).toBe(search)
    expect(search.value).toBe('tumble')
  }
  changeValue(filter, 'armor')
  changeValue(search, 'Search')
  expect(sheet.textContent).toContain('No skills match.')
  click(tab(sheet, 'Overview'))
  const selector = sheet.querySelector('#section')
  changeValue(selector, 'skills')
  expect(document.activeElement).toBe(selector)
  expect(sheet.querySelector('#skill-search').value).toBe('Search')
  expect(sheet.querySelector('#skill-filter').value).toBe('armor')
  click([...sheet.querySelectorAll('button')].find(button => button.textContent === 'Clear search and filter'))
  expect(sheet.querySelector('#skill-filter').value).toBe('all')
  expect(document.activeElement).toBe(sheet.querySelector('#skill-search'))
  expect(document.activeElement.value).toBe('')
})

test('opens and focuses an equipped item from Gear and closes it with the summary', () => {
  const sheet = render(<CharacterSheet />)
  click(tab(sheet, 'Gear'))
  const inventoryRow = summary(sheet, 'Leather jacket')
  click(inventoryRow)
  click(inventoryRow.parentElement.querySelector('.disclosure-body button'))
  const item = sheet.querySelector('#equipment-jacket')
  expect(item.open).toBe(true)
  expect(document.activeElement).toBe(item.querySelector('summary'))
  click(item.querySelector('summary'))
  expect(item.open).toBe(false)
  expect(document.activeElement).toBe(item.querySelector('summary'))
  click(tab(sheet, 'Gear'))
  const returned = summary(sheet, 'Leather jacket')
  expect(returned.parentElement.open).toBe(true)
  expect(document.activeElement).toBe(returned)
})

test('restores saved HP, temporary scores and notes after remounting', () => {
  const sheet = render(<CharacterSheet key="first" />)
  click(overviewRow(sheet, 'Current HP'))
  save(sheet, '#edit-hp', '-2')
  expect(sheet.querySelector('#edit-hp').form.querySelector('[role="status"]').textContent).toBe('Saved.')
  click(overviewRow(sheet, 'Strength (STR)'))
  save(sheet, '#edit-temporary-STR', '16')
  expect(overviewRow(sheet, 'Strength (STR)').textContent).toContain('16 (+3)')
  click(tab(sheet, 'Campaign & notes'))
  save(sheet, '#edit-notes', '  field notes\n')
  render(<CharacterSheet key="second" />)
  expect(sheet.querySelector('#edit-hp').value).toBe('-2')
  const injury = sheet.querySelector('[aria-label="Injury and recovery"]')
  expect(injury.textContent).toContain('Dying')
  expect(injury.closest('details, [hidden]')).toBeNull()
  expect(overviewRow(sheet, 'Strength (STR)').textContent).toContain('16 (+3)')
  click(tab(sheet, 'Campaign & notes'))
  expect(sheet.querySelector('#edit-notes').value).toBe('  field notes\n')
})

test('note shortcuts roll without submitting or changing the draft', async () => {
  const sheet = render(<CharacterSheet />)
  await act(async () => tab(sheet, 'Campaign & notes').click())
  const notes = sheet.querySelector('#edit-notes')
  changeValue(notes, 'Heal 1d8+2 or take 2d6 damage')
  click(sheet.querySelector('.note-editor [aria-label="Roll 1d8+2"]'))
  expect(sheet.querySelector('.roll-label').textContent).toBe('1d8+2')
  expect(notes.value).toBe('Heal 1d8+2 or take 2d6 damage')
})

test('linked damage rolls the printed formula once without opening the weapon', async () => {
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  await act(async () => tab(sheet, 'Combat').click())
  const weapon = sheet.querySelector('#equipment-club')
  const link = weapon.querySelector('summary .inline-roll')
  expect(link.textContent).toBe('1d6+2')
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    click(link)
    expect(weapon.open).toBe(false)
    expect(sheet.querySelectorAll('.roll-entry')).toHaveLength(1)
    expect(sheet.querySelector('.roll-result strong').textContent).toBe('3')
    click(link)
    expect(sheet.querySelectorAll('.roll-entry')).toHaveLength(2)
  } finally {
    random.mockRestore()
  }
})

test('records ability, save, skill and weapon rolls with their modifier breakdowns', async () => {
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  const buttons = pattern => [...sheet.querySelectorAll('main button.roll-button')]
    .find(button => pattern.test(button.getAttribute('aria-label')))
  const entries = () => [...sheet.querySelectorAll('.roll-entry')]
  expect(sheet.querySelector('.roll-history').textContent).toContain('No rolls yet.')
  click(sheet.querySelector('.quick-combat-link'))
  const setup = sheet.querySelector('#attack-setup')
  expect(setup.open).toBe(true)
  expect(document.activeElement).toBe(setup.querySelector('summary'))
  changeValue(setup.querySelector('input[type=number]'), '15')
  click(tab(sheet, 'Overview'))
  expect(sheet.querySelector('.quick-modifiers').textContent).toContain('Defense 15')
  click(sheet.querySelector('.quick-modifiers button'))
  expect(sheet.querySelector('.quick-modifiers')).toBeNull()
  const more = sheet.querySelector('.quick-combat-options')
  expect(more.open).toBe(false)
  expect(sheet.querySelector('#attack-setup')).toBeNull()
  expect(more.contains(buttons(/Club attack/))).toBe(false)
  expect(more.contains(buttons(/Club damage/))).toBe(false)
  expect(sheet.querySelector('.turn-options').open).toBe(false)
  click(overviewRow(sheet, 'Strength (STR)'))
  save(sheet, '#edit-temporary-STR', '16')
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
  try {
    click(buttons(/^Roll Strength/))
    expect(entries()[0].querySelector('strong').textContent).toBe('14')
    expect(entries()[0].textContent).toMatch(/Temporary Strength.*\+1/)
    click(buttons(/^Roll Fortitude/))
    expect(entries()[0].querySelector('strong').textContent).toBe('15')
    await openSkills(tab(sheet, 'Skills'))
    click(buttons(/^Roll Search$/))
    expect(entries()[0].querySelector('strong').textContent).toBe('17')
    await act(async () => tab(sheet, 'Combat').click())
    click(buttons(/Club.*attack/i))
    expect(entries()[0].querySelector('strong').textContent).toBe('16')
    click(buttons(/Club.*damage/i))
    expect(entries()[0].querySelector('strong').textContent).toBe('7')
    expect(entries()[0].querySelector('.roll-breakdown').textContent).toContain('1d6')
    expect(entries()).toHaveLength(5)
    click(entries()[0].querySelector('summary'))
    expect(entries()[0].querySelector('details').open).toBe(true)
  } finally {
    random.mockRestore()
  }
})

test('rolls a general formula and keeps recording when history is collapsed', () => {
  const sheet = render(<CharacterSheet />)
  const history = sheet.querySelector('.roll-history')
  const toggle = history.querySelector('[aria-expanded]')
  const body = document.getElementById(toggle.getAttribute('aria-controls'))
  const formula = history.querySelector('input')
  const submit = history.querySelector('[type="submit"]')
  const roller = formula.closest('details')
  const customRoll = roller.querySelector('summary')
  expect(customRoll.textContent).toBe('Custom roll')
  expect(roller.open).toBe(false)
  click(customRoll)
  expect(roller.open).toBe(true)
  changeValue(formula, 'd0')
  click(submit)
  expect(history.querySelector('[role="alert"]').textContent).toContain('Enter a dice formula')
  expect(history.querySelectorAll('.roll-entry')).toHaveLength(0)

  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
  try {
    changeValue(formula, '2d6 + 3')
    click(submit)
    const summary = history.querySelector('.roll-entry summary')
    expect([...summary.children].map(line => line.textContent)).toEqual(['Result 11', '2d6+3'])
    expect(history.querySelector('.roll-breakdown').textContent).toContain('Formula modifier+3')
    click(customRoll)
    expect(roller.open).toBe(false)
    expect(body.hidden).toBe(false)
    expect(summary.closest('details')).not.toBe(roller)
    click(toggle)
    expect(sheet.querySelector('main').hidden).toBe(true)
    expect(body.hidden).toBe(false)
    click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(body.hidden).toBe(true)
    click(sheet.querySelector('[aria-label="Roll Strength"]'))
    expect(history.querySelector('[role="status"]').textContent).toContain('Strength')
    click(toggle)
    expect(body.hidden).toBe(false)
    expect(history.querySelectorAll('.roll-entry')).toHaveLength(2)
    expect(roller.open).toBe(false)
    click(customRoll)
    expect(formula.value).toBe('2d6 + 3')
  } finally {
    random.mockRestore()
  }
})

test('restores sourced skill modifiers when Rowan’s sheet reloads', async () => {
  localStorage.setItem('d20-modern-fallout-rowan-v1', JSON.stringify({ hp: 12, notes: 'Legacy notes' }))
  const sheet = render(<CharacterSheet key="before-reload" />)
  await openSkills(tab(sheet, 'Skills'))
  expect(summary(sheet, 'Barter').textContent).toContain('0 ranks · −1')
  expect(summary(sheet, 'Repair').textContent).toMatch(/jury.rig/i)
  const balance = summary(sheet, 'Balance')
  click(balance)
  const row = balance.parentElement
  const trigger = row.querySelector('.skill-modifiers-trigger')
  click(trigger)
  changeValue(row.querySelector('[name="source"]'), 'Stable footing')
  changeValue(row.querySelector('[name="amount"]'), '+3')
  click(row.querySelector('.skill-modifiers-add'))
  changeValue(row.querySelectorAll('[name="source"]')[1], 'Heavy pack')
  changeValue(row.querySelectorAll('[name="amount"]')[1], '-1')
  click(row.querySelector('[type="submit"]'))
  expect(balance.textContent).toContain('0 ranks · +4')
  expect(document.activeElement).toBe(trigger)

  render(<CharacterSheet key="after-reload" />)
  expect(sheet.querySelector('#edit-hp').value).toBe('12')
  click(tab(sheet, 'Skills'))
  const restored = summary(sheet, 'Balance')
  expect(restored.textContent).toContain('0 ranks · +4')
  click(restored)
  const restoredRow = restored.parentElement
  expect(restoredRow.textContent).toContain('Stable footing+3')
  expect(restoredRow.textContent).toContain('Heavy pack−1')
  expect(summary(sheet, 'Barter').textContent).toContain('0 ranks · −1')

  click(restoredRow.querySelector('.skill-modifiers-trigger'))
  changeValue(restoredRow.querySelectorAll('[name="amount"]')[1], '-3')
  click(restoredRow.querySelector('[type="submit"]'))
  expect(restored.textContent).toContain('0 ranks · +2')
  expect(restoredRow.textContent).toContain('Stable footing+3')
  expect(restoredRow.textContent).toContain('Heavy pack−3')
  click(restoredRow.querySelector('.skill-modifiers-trigger'))
  click(restoredRow.querySelector('[aria-label^="Remove Stable footing"]'))
  click(restoredRow.querySelector('[type="submit"]'))

  render(<CharacterSheet key="after-removal" />)
  click(tab(sheet, 'Skills'))
  const final = summary(sheet, 'Balance')
  expect(final.textContent).toContain('0 ranks · −1')
  expect(final.parentElement.textContent).not.toContain('Stable footing')
  expect(final.parentElement.textContent).toContain('Heavy pack−3')
})

test('favorites survive reloads and roll from Overview without losing the search', () => {
  const sheet = render(<CharacterSheet key="before" />)
  const button = label => sheet.querySelector('[aria-label="' + label + '"]')
  const query = sheet.querySelector('#preview-query')
  changeValue(query, 'Spot')
  click(button('Favorite Spot'))
  click(button('Roll Spot'))
  click(button('Roll Spot'))
  expect(query.value).toBe('Spot')
  expect(sheet.querySelectorAll('.roll-entry')).toHaveLength(2)
  click(button('Show full-size roll history'))
  click(button('Collapse roll history'))
  expect(sheet.querySelector('.roll-latest').textContent).toContain('Spot')
  render(<CharacterSheet key="after" />)
  expect(button('Favorite Spot').getAttribute('aria-pressed')).toBe('true')
  expect(sheet.querySelectorAll('.quick-skills .skill-row')).toHaveLength(1)
  click(tab(sheet, 'Skills'))
  changeValue(sheet.querySelector('#skill-filter'), 'favorites')
  expect(sheet.querySelectorAll('.skill-row')).toHaveLength(1)
  button('Favorite Spot').focus()
  click(button('Favorite Spot'))
  expect(document.activeElement).toBe(sheet.querySelector('#skill-search'))
  expect(sheet.querySelectorAll('.skill-row')).toHaveLength(0)
  render(<CharacterSheet key="again" />)
  expect(sheet.querySelectorAll('.quick-skills .skill-row')).toHaveLength(4)
})

test('roster members retain separate favorite skills across switches and reloads', () => {
  const characters = ['one', 'two'].map(id => ({ ...sampleCharacter, created: true, name: id, id }))
  localStorage.setItem('d20-modern-fallout-created-v1', JSON.stringify({ activeId: 'one', characters }))
  const sheet = render(<CharacterSheet key="start" />)
  const switchTo = id => changeValue(sheet.querySelector('.creation-entry select'), id)
  const star = name => {
    changeValue(sheet.querySelector('#preview-query'), name)
    click(sheet.querySelector('[aria-label="Favorite ' + name + '"]'))
  }
  star('Search')
  switchTo('two')
  expect(sheet.querySelector('#preview-query').value).toBe('')
  star('Listen')
  switchTo('one')
  expect(sheet.querySelector('.favorite-skill').ariaLabel).toBe('Favorite Search')
  render(<CharacterSheet key="restored" />)
  expect(sheet.querySelector('.favorite-skill').ariaLabel).toBe('Favorite Search')
  switchTo('two')
  expect(sheet.querySelector('.favorite-skill').ariaLabel).toBe('Favorite Listen')
})

test('one control cycles through history sizes without losing the current section or rolls', () => {
  const sheet = render(<CharacterSheet />)
  const size = sheet.querySelector('.roll-size')
  expect(sheet.querySelectorAll('.roll-history-header button')).toHaveLength(1)
  expect(size.getAttribute('aria-label')).toBe('Show full-size roll history')
  expect(size.querySelector('svg')).toBeTruthy()
  const main = sheet.querySelector('main')
  changeValue(sheet.querySelector('#preview-query'), 'Spot')
  click(sheet.querySelector('[aria-label="Roll Spot"]'))
  click(size)
  expect(main.hidden).toBe(true)
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Spot')
  expect(sheet.querySelector('.tabs [aria-current]')).toBeNull()
  expect(size.getAttribute('aria-label')).toBe('Collapse roll history')
  expect(size.textContent).toBe('−')
  click(size)
  expect(main.hidden).toBe(false)
  expect(sheet.querySelector('#preview-query').value).toBe('Spot')
  expect(size.textContent).toBe('Rolls +')
  click(size)
  expect(sheet.querySelector('.roll-entry')).toBeTruthy()
  click(size)
  click(tab(sheet, 'Skills'))
  expect(main.hidden).toBe(false)
  expect(tab(sheet, 'Skills').getAttribute('aria-current')).toBe('page')
})

test('small screens start with a compact roll history that shows the latest action and result', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  try {
    const sheet = render(<CharacterSheet />)
    const roll = action => click(sheet.querySelector('[aria-label="Roll Club ' + action + '"]'))
    roll('attack')
    roll('damage')
    expect(sheet.querySelector('.roll-history-collapsed .roll-latest').textContent).toMatch(/Club damage\s+\d+/)
    const size = sheet.querySelector('.roll-size')
    expect(sheet.querySelector('[aria-label="Expand roll history"]').textContent).toBe('Rolls +')
    click(size)
    expect(sheet.querySelector('main').hidden).toBe(false)
    expect(size.getAttribute('aria-label')).toBe('Show full-size roll history')
    click(size)
    expect(sheet.querySelector('#section').selectedOptions[0].textContent).toBe('Roll history')
    expect(sheet.querySelectorAll('.roll-entry')).toHaveLength(2)
    click(size)
    expect(sheet.querySelector('.roll-history-collapsed')).toBeTruthy()
    click(size)
    click(size)
    changeValue(sheet.querySelector('#section'), 'overview')
    expect(sheet.querySelector('main').hidden).toBe(false)
    expect(sheet.querySelectorAll('.roll-entry')).toHaveLength(2)
    click(size)
    click(sheet.querySelector('[aria-label="Collapse roll history"]'))
    expect(sheet.querySelector('.roll-history-collapsed')).toBeTruthy()
    expect(sheet.querySelector('main').hidden).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})
