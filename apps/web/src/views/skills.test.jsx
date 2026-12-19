// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { QuickSkills } from './quick-skills.jsx'
import { Skills } from './skills.jsx'
import * as totals from '../skill-totals.js'
import { skillCheck } from '../../../../packages/rules/skill-check.js'

test('exposes labeled search, filters and advancement rank caps', () => {
  const onSearch = vi.fn()
  const onFilter = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onSearch={onSearch} onFilter={onFilter} />)
  const [search, filter] = [...sheet.querySelectorAll('label')].map(label => label.control)
  changeValue(search, 'Search')
  changeValue(filter, 'armor')
  expect(onSearch).toHaveBeenCalledWith('Search')
  expect(onFilter).toHaveBeenCalledWith('armor')
  const caps = sheet.querySelector('.skill-caps')
  expect(caps.open).toBe(false)
  click(caps.querySelector('summary'))
  expect(caps.textContent).toContain('Class 6 / Cross-class 3')
  const firstGroup = () => sheet.querySelector('.skill-shortcuts, .skill-list').className
  expect(firstGroup()).toBe('skill-shortcuts')
  render(<Skills character={sampleCharacter} query="surv" />)
  expect(firstGroup()).toBe('skill-list')
  const shortcut = sheet.querySelector('[aria-controls="skill-activities"]')
  click(shortcut)
  expect(document.activeElement).toBe(sheet.querySelector('#skill-activities > summary'))
  click(sheet.querySelector('#skill-activities .skill-return'))
  expect(document.activeElement).toBe(sheet.querySelector('#skill-search'))
  render(<Skills character={sampleCharacter} query="surv" combatChoices={{ speed: 'Highway' }} />)
  expect(firstGroup()).toBe('skill-shortcuts')
  expect(sheet.querySelector('.skill-shortcuts').textContent).toContain('Highway')
})

test('counts supplied effects once and explains typed effects excluded from the modifier', () => {
  expect(skillCheck({ ranks: 2, abilityMod: '+0', total: '+4', modifiers: [['Equipment', '+2']] },
    [{ source: 'Weather', amount: -1 }]).total).toBe('+3')

  const check = skillCheck({
    ranks: 1.5,
    abilityMod: '+0',
    modifiers: [
      { source: 'Training', amount: 2, type: 'competence' },
      { source: 'Practice', amount: 1, type: 'competence' },
      { source: 'Guide', amount: 3, type: 'circumstance', applies: false },
      { source: 'Injury', amount: -1, type: 'competence' },
    ],
  }, [{ source: 'Weather', amount: -1 }])
  expect(check.total).toBe('+1')
  expect(check.rows[1][1]).toContain('Another bonus of this type applies')
  expect(check.rows[2][1]).toContain('Does not apply to this check')
  expect(check.rows[3][1]).toBe('−1 · competence')
  expect(check.rollRows).toEqual([['Ranks', 1], ['Ability modifier', 0], ['Training', 2], ['Injury', -1], ['Weather', -1]])
})

test('uses temporary scores and manual modifiers while honoring untrained restrictions', () => {
  const onRoll = vi.fn()
  const character = {
    ...sampleCharacter,
    temporary: { INT: 16 },
    skillModifiers: { 'core.skill.search': [{ source: 'Smoke', amount: -2 }] },
  }
  const sheet = render(<Skills character={character} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Search"]'))
  expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({
    modifier: '+5', rows: [['Ranks', 4], ['INT modifier', 2], ['Temporary Intelligence score', 1], ['Smoke', -2]],
  }))
  click(sheet.querySelector('[aria-label="Roll Knowledge (INT check)"]'))
  expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({ modifier: 3 }))
  expect(sheet.querySelector('[aria-label="Roll Repair (jury-rig)"]')).not.toBeNull()
  expect(sheet.querySelector('[aria-label="Roll Sleight of Hand"]')).toBeNull()
})

test.each([['Skills', Skills], ['QuickSkills', QuickSkills]])('half ranks keep untrained restrictions and exceptions in %s (Core pp. 45–49, 71, 73, 76)', (_, View) => {
  const favoriteSkills = ['Tumble', 'Repair', 'Sleight of Hand']
  const onRoll = vi.fn()
  const show = (ranks, feats = []) => render(<View favoriteSkills={favoriteSkills} onRoll={onRoll}
    character={{ ...sampleCharacter, feats, skills: favoriteSkills.map(name => ({ name, ranks })) }} />)
  const sheet = show(0.5)
  const roll = name => sheet.querySelector('[aria-label="Roll ' + name + '"]')
  expect(roll('Tumble')).toBeNull()
  expect(roll('Repair')).toBeNull()
  expect(roll('Repair (jury-rig)')).toBeTruthy()
  expect(roll('Sleight of Hand')).toBeNull()
  expect(sheet.textContent).toContain('Concealing an item on the body by taking 10 only')
  show(0.5, [{ name: 'Jack of All Trades' }])
  expect(roll('Sleight of Hand')).toBeTruthy()
  click(roll('Tumble'))
  expect(onRoll.mock.lastCall[0].modifier).toBe('+2')
  show(1)
  click(roll('Tumble'))
  expect(onRoll.mock.lastCall[0].modifier).toBe('+3')
  expect(roll('Repair')).toBeTruthy()
  expect(roll('Sleight of Hand')).toBeTruthy()
})

test('adds ordinary armor penalties to affected skills and only to fast mounting or dismounting for Ride', () => {
  const onRoll = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onRoll={onRoll}
    activeArmor={{ name: 'Metal Armor', armorPenalty: -5, proficient: false }} />)
  click(sheet.querySelector('[aria-label="Roll Tumble"]'))
  click(sheet.querySelector('[aria-label="Roll Ride"]'))
  click(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]'))
  expect(onRoll.mock.calls.map(([roll]) => roll.modifier)).toEqual(['−2', '+2', '−3'])
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({
    rows: expect.arrayContaining([['Armor penalty (Metal Armor)', -5]]),
  }))
})

test('combines powered armor score penalties with its movement penalty, including Ride', () => {
  const onRoll = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onRoll={onRoll}
    activeArmor={{ name: 'Power Armor', armorPenalty: -4, proficient: false, powered: true, abilityScorePenalty: -4 }} />)
  click(sheet.querySelector('[aria-label="Roll Ride"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '−4', rows: [
    ['Ranks', 0], ['DEX modifier', 2], ['Power Armor (Dexterity score)', -2], ['Armor penalty (Power Armor)', -4],
  ] }))
  expect(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]')).toBeNull()
  render(<Skills character={sampleCharacter} onRoll={onRoll}
    activeArmor={{ name: 'Power Armor', armorPenalty: -6, proficient: true, powered: true }} />)
  click(sheet.querySelector('[aria-label="Roll Ride"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+2' }))
  expect(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]')).toBeNull()
})

test('applies Chamelion to Hide and keeps Berry Mentats Spot scoped to eligible targets', () => {
  const onRoll = vi.fn()
  const character = { ...sampleCharacter, conditions: [
    { name: 'Chamelion', effects: [{ op: 'add', target: 'skill.hide.check', value: 4, bonusType: 'competence' }] },
    { name: 'Berry Mentats', effects: [
      { op: 'add', target: 'ability.intelligence.score', value: 2 },
      { op: 'add', target: 'skill.check', value: 2, scope: { skill: 'spot', target: 'living creature', maxDistanceFeet: 30, excludesTotalCover: true } },
    ] },
  ] }
  const sheet = render(<Skills character={character} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Hide"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+6', rows: expect.arrayContaining([['Chamelion', 4]]) }))
  click(sheet.querySelector('[aria-label="Roll Search"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+7' }))
  click(sheet.querySelector('[aria-label="Roll Spot"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+0' }))
  click(sheet.querySelector('[aria-label="Roll Spot (living creature within 30 ft)"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: '+2' }))
})

test('shows whole ranks and combines text search with training and armor flags', () => {
  const sheet = render(<Skills character={sampleCharacter} query="  SURVIVAL " />)
  expect(sheet.querySelector('summary strong').textContent).toBe('2 ranks · +2')
  expect(sheet.querySelector('[role="status"]').textContent).toBe('1 skill found.')
  render(<Skills character={sampleCharacter} filter="trained" />)
  expect([...sheet.querySelectorAll('summary span')].map(node => node.textContent)).toContain('Tumble')
  render(<Skills character={sampleCharacter} filter="armor" />)
  expect([...sheet.querySelectorAll('details')].find(row => row.querySelector('summary span').textContent === 'Tumble')
    .textContent).toContain('May apply')
  render(<Skills character={sampleCharacter} query="search" filter="trained" />)
  expect(sheet.textContent).toContain('No skills match.')
})

test('filters favorites and keeps the star separate from details and rolls', () => {
  const onToggleFavorite = vi.fn()
  const onRoll = vi.fn()
  const props = { character: sampleCharacter, onRoll, filter: 'favorites', onToggleFavorite }
  const sheet = render(<Skills {...props} />)
  expect(sheet.textContent).toContain('No favorite skills yet')
  render(<Skills {...props} favoriteSkills={['Spot', 'Search']} query="spot" />)
  expect(sheet.querySelectorAll('.skill-row')).toHaveLength(1)
  const star = sheet.querySelector('[aria-label="Favorite Spot"]')
  expect(star.getAttribute('aria-pressed')).toBe('true')
  click(star)
  expect(onToggleFavorite).toHaveBeenCalledWith('Spot')
  expect(sheet.querySelector('details').open).toBe(false)
  expect(onRoll).not.toHaveBeenCalled()
  expect(sheet.querySelector('.skill-ability').textContent).toBe('WIS')
  expect(sheet.querySelector('summary b').textContent).toBe('+0')
})

test('quick checks show four ranked defaults or the first four available favorites in saved order', () => {
  const sheet = render(<QuickSkills character={sampleCharacter} />)
  const names = () => [...sheet.querySelectorAll('.skill-name')].map(node => node.textContent)
  expect(names()).toEqual(['Search', 'Knowledge (technology)', 'Survival', 'Tumble'])
  render(<QuickSkills character={sampleCharacter} favoriteSkills={['Unavailable', 'Spot', 'Search', 'Ride', 'Balance', 'Hide']} />)
  expect(names()).toEqual(['Spot', 'Search', 'Ride', 'Balance'])
  expect(sheet.textContent).toContain('Favorites · First 4')
  render(<QuickSkills character={sampleCharacter} favoriteSkills={['Unavailable']} />)
  expect(names()).toEqual(['Search', 'Knowledge (technology)', 'Survival', 'Tumble'])
})

test('quick checks compute only displayed favorites and update totals after edits and armor changes', () => {
  const spy = vi.spyOn(totals, 'skillTotals')
  try {
    const favoriteSkills = ['Unavailable', 'Search', 'Balance', 'Ride', 'Spot', 'Hide']
    const show = (character, activeArmor) => render(<QuickSkills character={character} activeArmor={activeArmor}
      favoriteSkills={favoriteSkills} onRoll={vi.fn()} />)
    const sheet = show(sampleCharacter)
    const value = skill => sheet.querySelector(`[aria-label="Roll ${skill}"]`).closest('.skill-row').querySelector('summary b').textContent
    expect(spy.mock.calls.map(([, skill]) => skill.name)).toEqual(['Search', 'Balance', 'Ride', 'Spot'])
    show(sampleCharacter)
    expect(spy).toHaveBeenCalledTimes(4)
    expect(value('Search')).toBe('+6')
    const edited = { ...sampleCharacter, skillModifiers: { 'core.skill.search': [{ source: 'Smoke', amount: -2 }] } }
    show(edited)
    expect(value('Search')).toBe('+4')
    expect(value('Balance')).toBe('+2')
    show(edited, { name: 'Metal Armor', armorPenalty: -5 })
    expect(value('Balance')).toBe('−3')
  } finally {
    spy.mockRestore()
  }
})

test('quick search stays in place for repeated rolls and restores favorites when cleared', () => {
  const onRoll = vi.fn()
  const onSearch = vi.fn()
  const onToggleFavorite = vi.fn()
  const sheet = render(<QuickSkills character={sampleCharacter} onRoll={onRoll} onSearch={onSearch}
    onToggleFavorite={onToggleFavorite} favoriteSkills={['Spot']} activeArmor={{ name: 'Metal Armor', armorPenalty: -5 }} />)
  const input = sheet.querySelector('#preview-query')
  changeValue(input, '  rIDE ')
  click(sheet.querySelector('[aria-label="Favorite Ride"]'))
  expect(onToggleFavorite).toHaveBeenCalledWith('Ride')
  const roll = sheet.querySelector('[aria-label="Roll Ride"]')
  click(roll)
  click(roll)
  click(sheet.querySelector('[aria-label="Roll Ride (fast mount or dismount)"]'))
  expect(onRoll.mock.calls.map(([check]) => check.modifier)).toEqual(['+2', '+2', '−3'])
  expect(onSearch).not.toHaveBeenCalled()
  click(input.form.querySelector('[type="submit"]'))
  expect(onSearch).toHaveBeenCalledWith('  rIDE ')
  changeValue(input, 'Repair')
  expect(sheet.querySelector('[aria-label="Roll Repair (jury-rig)"]')).not.toBeNull()
  changeValue(input, 'Sleight')
  expect(sheet.textContent).toContain('taking 10 only')
  expect(sheet.querySelector('.roll-button')).toBeNull()
  changeValue(input, 'Knowledge')
  expect(sheet.querySelector('[aria-label="Roll Knowledge (INT check)"]')).not.toBeNull()
  changeValue(input, 'zzzz')
  expect(sheet.textContent).toContain('No skills match.')
  changeValue(input, '')
  expect(sheet.querySelector('.skill-name').textContent).toBe('Spot')
  expect(sheet.querySelectorAll('.skill-row')).toHaveLength(1)
})
