// @vitest-environment jsdom
import React from 'react'
import { test, expect, vi } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { leaderAttributes, sidekickLevels } from '../../../packages/compendium/sidekick.js'
import past from '../../../rules/converted/past-player-options.json'
import { levelUp } from '../../../packages/rules/level-up.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { activateAbility, availableAbilities } from '../../../packages/rules/activations.js'
import { recordSidekick, sidekickGrant, sidekickOffer } from '../../../packages/rules/sidekick.js'
import { weatherSave } from '../../../packages/rules/weather.js'
import { activationCheck } from './ability-activation.js'
import { progressionHero } from './campaign-fixtures.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { Weather } from './views/weather.jsx'
import { Skills } from './views/skills.jsx'
import { changeValue, click, render } from './test-dom.js'

const rules = listCampaignRules()
const key = 'past.rule.explorer-bonus-language'
const language = { [key]: 'Spanish', [key + '-writing']: 'Has a written form' }

// Isolate the level award with a manually entered prior multiclass history.
function promote(level, features, spoken = false) {
  const classId = 'past.class.explorer'
  const sheet = progressionHero('Human', [{ name: 'Strong', levels: 4 },
    { name: 'Expedition Explorer', levels: level - 1, id: classId }], {
    skills: [], xp: (level + 4) * (level + 3) * 500,
    languages: [{ name: 'Spanish', spoken, literate: true, trained: true }],
  })
  return levelUp(sheet, progressionCatalog(sheet, rules),
    { classId, hpRoll: 4, purchases: { 'core.skill.survival': 9 }, profession: 3, features })
}

test('Explorer workflow adds speech to literacy but rejects known speech (Past pp. 35–36)', () => {
  const base = progressionHero('Human', [{ name: 'Strong', levels: 4 }])
  const hero = progressionCatalog(base, rules).classes.find(c => c.id === 'past.class.explorer')
  const first = advancedFeatures(base, {}, { hero, levels: 1 })
  expect(first.feats.map(row => row.name)).toContain('Track')
  const explorer = { ...base, classes: [{ name: 'Expedition Explorer', levels: 1 }] }
  const sweep = availableAbilities(explorer, []).find(row => row.name === 'Sweep')
  const active = activateAbility(explorer, [], { id: sweep.id }, {}).updated
  const spot = sheet => activationCheck(sheet, { skill: 'spot' }).modifier
  expect(spot(active)).toBe(spot(explorer) + 4)
  const result = promote(3, language)
  expect(result.errors).toEqual([])
  saveCharacter(localStorage, result.character)
  const saved = loadCharacter(localStorage)
  expect(saved.languages).toEqual([{ name: 'Spanish', spoken: true, literate: true, trained: true }])
  expect(saved.skills.some(row => row.name === 'Speak Language')).toBe(false)
  expect(promote(3, language, true).errors).toContain('Choose a language you do not already speak.')
})

test('Explorer workflow keeps Take 10 under stress on selected class skills only after reload (Past p. 36)', () => {
  const result = promote(7, { 'past.rule.explorer-skill-mastery': ['Survival','Balance','Spot','Swim','Drive'] })
  expect(result.errors).toEqual([])
  saveCharacter(localStorage, result.character)
  const root = render(<Skills character={loadCharacter(localStorage)} onRoll={vi.fn()} onSearch={vi.fn()} onFilter={vi.fn()} />)
  const row = name => root.querySelector('[aria-label="Roll ' + name + '"]').closest('.skill-row')
  expect(row('Survival').textContent).toContain('Take 10 under stress')
  expect(row('Jump').textContent).not.toContain('Take 10 under stress')
})

test('Explorer workflow Sidekick uses leader score, level cap, and departure timing across reloads (Past pp. 19–20, 35–36)', () => {
  const table = id => past.records.find(row => row.id === 'past.table.' + id).rows
  expect(leaderAttributes).toEqual(table('leader-attributes-for-minions-and-sidekick'))
  expect(sidekickLevels).toEqual(table('sidekick-level-lookup').map(row => row.sidekickLevel))
  const result = promote(10, {})
  expect(result.errors).toEqual([])
  const hero = result.character
  expect(sidekickGrant({ ...hero, classes: [{ name: 'Ruins Explorer', levels: 10 }] })).toBeUndefined()
  const lookup = reputation => sidekickOffer({ ...hero, saves: [['Reputation', reputation]] })
  expect(lookup(-12)).toMatchObject({ score: 1, maximum: null })
  expect(lookup(-11)).toMatchObject({ score: 2, maximum: 1 })
  expect(lookup(20)).toMatchObject({ score: 33, listed: 17, maximum: 13 })
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet loadRules={async () => rules} />)
  const open = () => changeValue(root.querySelector('#section'), 'progression')
  const button = text => [...root.querySelectorAll('.sidekick button')].find(b => b.textContent === text)
  const input = () => root.querySelector('.sidekick input:not([type=checkbox])')
  const saved = () => sidekickGrant(loadCharacter(localStorage)).companion
  open()
  click(root.querySelector('.sidekick input[type=checkbox]'))
  changeValue(input(), 'Remy')
  click(button('Recruit sidekick'))
  expect(saved()).toMatchObject({ name: 'Remy', attributes: ['Fair and generous'] })
  expect(recordSidekick(loadCharacter(localStorage), [], 'Taylor').error).toContain('Only one')
  click(button('Record departure or death'))
  expect(saved().departed).toBe('Remy')
  render(<CharacterSheet key="reload" loadRules={async () => rules} />)
  open()
  changeValue(input(), 'Taylor')
  expect(button('Recruit sidekick').disabled).toBe(true)
  click([...root.querySelectorAll('.sidekick input[type=checkbox]')].at(-1))
  click(button('Recruit sidekick'))
  expect(saved().name).toBe('Taylor')
  expect(saved().departed).toBeUndefined()
})

test('Explorer workflow Endurance applies only to listed checks and never increases shared protection (Core p. 83)', () => {
  const hero = promote(3, language).character
  const plain = weatherSave(hero, {})
  const cold = weatherSave(hero, { extremeCold: true, total: 17, movement: 'half' })
  expect(cold.modifier).toBe(plain.modifier + 8)
  expect(cold.shareBonus).toBe(2)
  expect(weatherSave(hero, { temperature: true }).modifier).toBe(plain.modifier + 4)
  const onRoll = vi.fn()
  const root = render(<Weather character={hero} onRoll={onRoll} />)
  for (const [label, spec] of [['Swim', { skill: 'swim' }], ['Constitution', { ability: 'CON' }], ['Fortitude against suffocation', { save: 'Fortitude' }]]) {
    click(root.querySelector('[aria-label^="Roll ' + label + '"]'))
    expect(onRoll.mock.lastCall[0].modifier).toBe(activationCheck(hero, spec).modifier + 4)
  }
})
